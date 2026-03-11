const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'turan_jwt_secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { userId: user.id, username: user.username, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
  return { accessToken, refreshToken };
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

module.exports = { generateTokens, verifyToken };