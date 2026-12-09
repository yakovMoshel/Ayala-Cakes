const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const User = require('../DL/Models/userModel');

// One message for every failure, so the response does not reveal which emails exist.
const INVALID_CREDENTIALS = 'Invalid email or password';

async function login(email, password) {
  // Reject non-strings so a JSON object cannot become a query operator (e.g. { "$ne": null }).
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new Error(INVALID_CREDENTIALS);
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new Error(INVALID_CREDENTIALS);
  }

  const passwordMatch = await bcryptjs.compare(password, user.password);
  if (!passwordMatch) {
    throw new Error(INVALID_CREDENTIALS);
  }

  const token = jwt.sign(
    { userId: user._id, role: user.role },
    process.env.SECRET_CODE,
    { expiresIn: '60d' }
  );
  return token;
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token == null) return res.status(401).json({ message: 'No token provided' });

  jwt.verify(token, process.env.SECRET_CODE, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }

    req.user = user;
    next();
  });
}



async function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.SECRET_CODE)
    const user = await User.findById(decoded.userId)
    return !!user
  } catch (error) {
    return false
  }
}


module.exports = { login, authenticateToken,verifyToken };
