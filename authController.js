const { Op } = require('sequelize');
const { User } = require('../models');
const { generateTokens } = require('../utils/jwt');

class AuthController {
  async register(req, res) {
    try {
      const { username, email, password, fullName, phone } = req.body;
      if (!username || !email || !password) {
        return res.status(400).json({ success: false, error: 'Заполните все обязательные поля' });
      }
      if (password.length < 6) {
        return res.status(400).json({ success: false, error: 'Пароль должен содержать минимум 6 символов' });
      }
      // Валидация телефона
      if (phone) {
        const phonePatterns = {
          KG: /^\+996[0-9]{9}$/,
          KZ: /^\+7[0-9]{10}$/,
          UZ: /^\+998[0-9]{9}$/,
          TJ: /^\+992[0-9]{9}$/,
          TM: /^\+993[0-9]{8}$/
        };
        const cleanedPhone = phone.replace(/\s+/g, '');
        let isValidPhone = false;
        for (let pattern of Object.values(phonePatterns)) {
          if (pattern.test(cleanedPhone)) {
            isValidPhone = true;
            break;
          }
        }
        if (!isValidPhone) {
          return res.status(400).json({
            success: false,
            error: 'Неверный формат телефона. Используйте международный формат: +996XXXXXXXXX (KG), +7XXXXXXXXXX (KZ), +998XXXXXXXXX (UZ), +992XXXXXXXXX (TJ), +993XXXXXXXX (TM)'
          });
        }
      }
      const existingUser = await User.findOne({ where: { [Op.or]: [{ username }, { email }] } });
      if (existingUser) {
        return res.status(409).json({ success: false, error: 'Пользователь с таким email или логином уже существует' });
      }
      const user = await User.create({
        username,
        email,
        password,
        fullName,
        phone: phone ? phone.replace(/\s+/g, '') : null,
        role: 'viewer'
      });
      const tokens = generateTokens(user);
      req.session.userId = user.id;
      req.session.userRole = user.role;
      req.session.username = user.username;
      res.status(201).json({ success: true, message: 'Регистрация успешно завершена', tokens, user: user.toJSON() });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ success: false, error: 'Ошибка при регистрации' });
    }
  }

  async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Введите email и пароль' });
      }
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(401).json({ success: false, error: 'Неверный email или пароль' });
      }
      const isValidPassword = await user.validatePassword(password);
      if (!isValidPassword) {
        return res.status(401).json({ success: false, error: 'Неверный email или пароль' });
      }
      if (!user.isActive) {
        return res.status(403).json({ success: false, error: 'Аккаунт деактивирован' });
      }
      await user.update({ lastLogin: new Date() });
      const tokens = generateTokens(user);
      req.session.userId = user.id;
      req.session.userRole = user.role;
      req.session.username = user.username;
      req.session.fullName = user.fullName;
      res.json({ success: true, message: 'Вход выполнен успешно', tokens, user: user.toJSON() });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ success: false, error: 'Ошибка при входе в систему' });
    }
  }

  logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ success: false, error: 'Ошибка при выходе из системы' });
      }
      res.clearCookie('connect.sid');
      res.json({ success: true, message: 'Выход выполнен успешно' });
    });
  }

  async getCurrentUser(req, res) {
    try {
      const user = await User.findByPk(req.userId, { attributes: { exclude: ['password'] } });
      if (!user) {
        return res.status(404).json({ success: false, error: 'Пользователь не найден' });
      }
      res.json({ success: true, user: user.toJSON() });
    } catch (error) {
      console.error('Get current user error:', error);
      res.status(500).json({ success: false, error: 'Ошибка сервера' });
    }
  }

  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ success: false, error: 'Требуется refresh token' });
      }
      const { verifyToken } = require('../utils/jwt');
      const decoded = verifyToken(refreshToken);
      if (!decoded || decoded.type !== 'refresh') {
        return res.status(403).json({ success: false, error: 'Недействительный refresh token' });
      }
      const user = await User.findByPk(decoded.userId);
      if (!user || !user.isActive) {
        return res.status(404).json({ success: false, error: 'Пользователь не найден' });
      }
      const tokens = generateTokens(user);
      res.json({ success: true, message: 'Токен обновлен', tokens });
    } catch (error) {
      console.error('Refresh token error:', error);
      res.status(500).json({ success: false, error: 'Ошибка обновления токена' });
    }
  }

  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, error: 'Заполните все поля' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, error: 'Новый пароль должен содержать минимум 6 символов' });
      }
      const user = await User.findByPk(req.userId);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Пользователь не найден' });
      }
      const isValid = await user.validatePassword(currentPassword);
      if (!isValid) {
        return res.status(400).json({ success: false, error: 'Неверный текущий пароль' });
      }
      user.password = newPassword;
      await user.save();
      res.json({ success: true, message: 'Пароль успешно изменен' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ success: false, error: 'Ошибка смены пароля' });
    }
  }

  async updateProfile(req, res) {
    try {
      const { fullName, phone } = req.body;
      const user = await User.findByPk(req.userId);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Пользователь не найден' });
      }
      if (phone) {
        const phonePatterns = {
          KG: /^\+996[0-9]{9}$/,
          KZ: /^\+7[0-9]{10}$/,
          UZ: /^\+998[0-9]{9}$/,
          TJ: /^\+992[0-9]{9}$/,
          TM: /^\+993[0-9]{8}$/
        };
        const cleanedPhone = phone.replace(/\s+/g, '');
        let isValidPhone = false;
        for (let pattern of Object.values(phonePatterns)) {
          if (pattern.test(cleanedPhone)) {
            isValidPhone = true;
            break;
          }
        }
        if (!isValidPhone) {
          return res.status(400).json({ success: false, error: 'Неверный формат телефона' });
        }
        user.phone = cleanedPhone;
      }
      if (fullName) user.fullName = fullName;
      await user.save();
      res.json({ success: true, message: 'Профиль обновлен', user: user.toJSON() });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ success: false, error: 'Ошибка обновления профиля' });
    }
  }
}

module.exports = new AuthController();