const userModel = require('../models/users.model')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
};

function sanitizeUser(user) {
    return {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
    };
}

async function registerUser(req, res){
    const { username, email, password, role } = req.body;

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

    const existingUser = await userModel.findOne(
        { $or: [{ username }, { email }] }
    ); // it returns true if either username or email already exists

    if(existingUser){
        return res.status(400).json({ message: 'Username or email already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
        username,
        email,
        password: hashedPassword,
        role
    });

    const token = jwt.sign(
        {id: user._id,
        role: user.role
        },
        process.env.JWT_SECRET
    )

    res.cookie('token', token, cookieOptions)

    res.status(201).json({ message: 'User registered successfully', user: sanitizeUser(user) });

}

async function LoginUser(req, res){
    const { username, email, password } = req.body;

    const user = await userModel.findOne({
        $or:[
            {username},
            {email}
        ]
    })

    if(!user){
        res.status(400).json({ message: 'Invalid username or email' });
    }

    const ispassswordvalid = await bcrypt.compare(password, user.password)

    if(!ispassswordvalid){
        res.status(400).json({
            message: 'Invalid password'
        })
    }

    const token = jwt.sign(
        { id:user._id,
        role: user.role
         },
        process.env.JWT_SECRET
    )

    res.cookie('token', token, cookieOptions)

    res.status(200).json(
        { message: 'User logged in successfully', user: sanitizeUser(user) }
    )
}

async function logoutUser(req, res){
    res.clearCookie('token');
    res.status(200).json({ message: 'User logged out successfully' });
}

module.exports = { registerUser , LoginUser, logoutUser }