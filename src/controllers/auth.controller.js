const userModel = require('../models/users.model')

async function registerUser(req, res){
    const { username, email, password, role } = req.body;

    const existingUser = await userModel.findOne(
        { $or: [{ username }, { email }] }
    ); // endhuku anthey it returns true if either username or email already exists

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

    res.cookie('token', token)

    res.status(201).json({ message: 'User registered successfully', user });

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

    res.cookie('token', token)

    res.status(200).json(
        { message: 'User logged in successfully', token , user}
    )
}

async function logoutUser(req, res){
    res.clearCookie('token');
    res.status(200).json({ message: 'User logged out successfully' });
}

module.exports = { registerUser , LoginUser, logoutUser }