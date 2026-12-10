const userModel = require('../models/users.model')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const isProduction = process.env.NODE_ENV === 'production';

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax'),
    maxAge: 7 * 24 * 60 * 60 * 1000
};

function sanitizeUser(user) {
    return {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        phoneNumber: user.phoneNumber,
        assignedVillages: user.assignedVillages,
        isActive: user.isActive !== false
    };
}

async function registerUser(req, res){
    const { username, email, password, role } = req.body;

    if (role !== undefined && role !== 'aww') {
        return res.status(403).json({ message: 'Public registration is restricted to AWW accounts only' });
    }

    if (!username || !email || !password) {
        return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (typeof email !== 'string' || !emailRegex.test(email.trim())) {
        return res.status(400).json({ message: 'Invalid email format' });
    }

    if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    const normalizedUsername = String(username).trim();
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await userModel.findOne(
        { $or: [{ username: normalizedUsername }, { email: normalizedEmail }] }
    );

    if(existingUser){
        return res.status(400).json({ message: 'Username or email already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
        username: normalizedUsername,
        email: normalizedEmail,
        password: hashedPassword,
        role: 'aww'
    });

    const token = jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    )

    res.cookie('token', token, cookieOptions)

    return res.status(201).json({ message: 'User registered successfully', user: sanitizeUser(user) });

}

async function LoginUser(req, res){
    const { username, email, password } = req.body;

    if ((!username && !email) || !password) {
        return res.status(400).json({ message: 'Username or email and password are required' });
    }

    const queryConditions = [];
    if (username) queryConditions.push({ username: String(username).trim() });
    if (email) queryConditions.push({ email: String(email).trim().toLowerCase() });

    const user = await userModel.findOne({ $or: queryConditions });

    if(!user){
        return res.status(400).json({ message: 'Invalid username or email' });
    }

    if(user.isActive === false){
        return res.status(403).json({ message: 'Account is deactivated. Please contact an administrator.' });
    }

    const ispassswordvalid = await bcrypt.compare(password, user.password)

    if(!ispassswordvalid){
        return res.status(400).json({
            message: 'Invalid password'
        })
    }

    const token = jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    )

    res.cookie('token', token, cookieOptions)

    return res.status(200).json(
        { message: 'User logged in successfully', user: sanitizeUser(user) }
    )
}

async function getCurrentUser(req, res){
    const user = await userModel.findById(req.user.id).select('-password');
    if(!user){
        return res.status(401).json({ message: 'Unauthorized' });
    }
    if(user.isActive === false){
        return res.status(403).json({ message: 'Account is deactivated' });
    }
    return res.status(200).json({ user: sanitizeUser(user) });
}

async function logoutUser(req, res){
    res.clearCookie('token', cookieOptions);
    return res.status(200).json({ message: 'User logged out successfully' });
}

module.exports = { registerUser , LoginUser, logoutUser, getCurrentUser }