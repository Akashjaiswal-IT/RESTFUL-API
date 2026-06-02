import User from "./auth.model.js";
import ApiError from "./../../common/utils/api-error.js";
import crypto from "crypto";
import { sendVerificationEmail, sendPasswordResetEmail } from "../../common/config/email.js";
import { generateAccessToken, generateRefreshToken, generateResetToken, verifyAccessToken, verifyRefreshToken } from "../../common/utils/jwt.utils.js";
import fs from "fs";
import imagekit from "../../common/config/imagekit.js";
import { toFile } from "@imagekit/nodejs";

const hashToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
}

const register = async ({name, email, password}) => {
    const existing = await User.findOne({ email });
    if (existing) throw ApiError.conflict("Email already exists");

    const { rawToken, hashedToken } = generateResetToken();

    const user = await User.create({ name, email, password, verificationToken: hashedToken });

    try {
        await sendVerificationEmail(email, rawToken);
    } catch (err) {
        user.verificationToken = null;
        await user.save({ validateBeforeSave: false });
        throw ApiError.internal("Failed to send verification email", err.message);
    }

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.verificationToken;
    return userObj;
}

const login = async ({ email, password }) => {
    const user = await User.findOne({ email }).select("+password");
    if (!user) throw ApiError.unauthorized("Invalid email or password");

    const isMatch = await user.comparePassword(password);
    if (!isMatch) throw ApiError.unauthorized("Invalid email or password");
    
    if (!user.isVerified) throw ApiError.unauthorized("Please verify your email before logging in");

    const accessToken = generateAccessToken({ id: user._id, role: user.role });
    const refreshToken = generateRefreshToken({ id: user._id });

    user.refreshToken = hashToken(refreshToken);
    await user.save({ validateBeforeSave: false });
    
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshToken;
    return { user: userObj, accessToken, refreshToken };
}

const refresh = async (refreshToken) => {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id).select("+refreshToken");
    if (!user || !user.refreshToken || hashToken(refreshToken) !== user.refreshToken) {
        throw ApiError.unauthorized("Invalid refresh token");
    }

    const newAccessToken = generateAccessToken({ id: user._id, role: user.role });
    const newRefreshToken = generateRefreshToken({ id: user._id });

    user.refreshToken = hashToken(newRefreshToken);
    await user.save({ validateBeforeSave: false });

    return { accessToken: newAccessToken};
}

const logout = async (userId) => {
    const user = await User.findById(userId).select("+refreshToken");
    if (user) {
        user.refreshToken = null;
        await user.save({ validateBeforeSave: false });
    }
}

const verifyEmail = async (token) => {
    const hashedToken = hashToken(token);
    const user = await User.findOne({ verificationToken: hashedToken }).select("+verificationToken");
    if (!user) throw ApiError.badRequest("Invalid or expired verification token");

    user.isVerified = true;
    user.verificationToken = null;
    await user.save({ validateBeforeSave: false });
    return user;
}

const forgotPassword = async (email) => {
    const user = await User.findOne({ email });
    if (!user) throw ApiError.notFound("User not found");

    const { rawToken, hashedToken } = generateResetToken();
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;
    await user.save({ validateBeforeSave: false });
    
    try {
        await sendPasswordResetEmail(email, rawToken);
    } catch (err) {
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save({ validateBeforeSave: false });
        throw ApiError.internal("Failed to send password reset email", err.message);
    }
}

const resetPassword = async (token, newPassword) => {
    const hashedToken = hashToken(token);
    const user = await User.findOne({ resetPasswordToken: hashedToken, resetPasswordExpires: { $gt: Date.now() } }).select("+resetPasswordToken +resetPasswordExpires");
    if (!user) throw ApiError.badRequest("Invalid or expired reset token");

    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
}

const getMe = async (userId) => {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound("User not found");

    return user;
}

const avatarUpload = async (userId, file) => {
    try {
        const fileBuffer = fs.readFileSync(file.path);
        const imagekitFile = await toFile(fileBuffer, file.filename, { type: file.mimetype });
        const uploadResponse = await imagekit.files.upload({
            file: imagekitFile,
            fileName: file.filename,
            folder: "/user-avatars"
        });
        await User.findByIdAndUpdate(userId, { avatar: uploadResponse.url }, { new: true });
        fs.unlinkSync(file.path);
        return { avatarUrl: uploadResponse.url, fileId:uploadResponse.fileId };
    }
    catch (err) {
        try {
            if (file.path && fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
        } catch (unlinkErr) {
            console.error("Failed to delete temp file:", unlinkErr);
        }
        console.log(err);
        throw ApiError.internal("Failed to upload avatar", err.message);
    }
}

export default {
    register,
    login,
    refresh,
    logout,
    verifyEmail,
    resetPassword,
    getMe,
    forgotPassword,
    avatarUpload
}
