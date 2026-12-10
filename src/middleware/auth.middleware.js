const jwt = require('jsonwebtoken');
const userModel = require('../models/users.model');

function authorizeRole(allowedRoles){
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    return async function(req, res, next){
        const token = req.cookies.token;

        if(!token){
            return res.status(401).json({
                message: 'Unauthorized'
            })
        }

        try{
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            if(!roles.includes(decoded.role)){
                return res.status(403).json({
                    message: 'Forbidden'
                })
            }

            const dbUser = await userModel.findById(decoded.id).select('role isActive');
            if(!dbUser){
                return res.status(401).json({
                    message: 'Unauthorized'
                })
            }

            if(dbUser.isActive === false){
                return res.status(403).json({
                    message: 'Account is deactivated'
                })
            }

            if(!roles.includes(dbUser.role)){
                return res.status(403).json({
                    message: 'Forbidden'
                })
            }

            req.user = { ...decoded, role: dbUser.role };
            next();
        } catch (error) {
            return res.status(401).json({
                message: 'Unauthorized'
            })
        }
    }
}

const authAww = authorizeRole('aww');
const authAdmin = authorizeRole('admin');
const authAny = authorizeRole(['aww', 'admin']);


module.exports = { authAww, authAdmin, authAny }