import multer from "multer";


// buffer storage for multer
// const upload = multer();
// app.post("/upload", upload.single("file"), (req, res) => { // field name is "file"
//   if (!req.file) throw ApiError.badRequest("No file uploaded");
//   ApiResponse.ok(res, "File uploaded successfully", { filename: req.file.originalname });
//   console.log("Uploaded file:", req.file);
// });



const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/uploads/");
  },

  filename: (req, file, cb) => {
    const uniqueSuffix =
      Date.now() + "-" + Math.round(Math.random() * 1e9);

    cb(null, uniqueSuffix + "-" + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    console.log(file.originalname, file.mimetype);
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "application/pdf",
      "application/octet-stream"
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG and PDF files are allowed"));
    }
  }
});

export default upload;



// // disk storage for multer
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, "public/uploads/");
//   },
//   filename: (req, file, cb) => {
//     const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
//     cb(null, uniqueSuffix + "-" + file.originalname);
//   }
// });


// const upload = multer({ storage,
//   limits: { fileSize: 5 * 1024 * 1024 }, 
//   fileFilter: (req, file, cb) => {
//     const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
//     if (allowedTypes.includes(file.mimetype)) {
//       cb(null, true);
//     } else {
//       cb(new Error("Only JPEG, PNG, and PDF files are allowed"));
//     }
//   }
// });

// app.post("/upload", upload.fields([
//   { name: "photos", maxCount: 3 },
//   { name: "file", maxCount: 5 }
// ]), (req, res) => {
//   if (!req.files || Object.keys(req.files).length === 0) {
//     throw ApiError.badRequest("No files uploaded");
//   }
//   const uploadedFiles = [];
//   for (const field in req.files) {
//     req.files[field].forEach(file => {
//       uploadedFiles.push({ field, filename: file.filename });
//     });
//   }
//   ApiResponse.ok(res, "Files uploaded successfully", { files: uploadedFiles });
//   console.log("Uploaded files:", req.files);
// });

