import express from "express";
import cookieParser from "cookie-parser";
import authRoute from "./module/auth/auth.route.js";
import ApiError from "./common/utils/api-error.js";
import ApiResponse from "./common/utils/api-response.js";
import path from "path";
import uploadRoute from "./module/auth/auth.route.js";
import multer from "multer";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended : true }));
app.use(cookieParser());

app.use("/api/upload", uploadRoute);

app.use("/api/auth", authRoute);

app.use((req, res, next) => {
  next(ApiError.notFound("Endpoint not found"));
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: err.message,
      by: "Multer" 
    });
  }
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json(ApiError.formatErrorResponse(err));
});

export default app;