
const mongoose = require("mongoose");
const Course = require("../models/Course");

const allowedLevels = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
  "All Levels"
];

const allowedStatuses = ["Draft", "Published", "Archived"];

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ==========================================
// 1. CREATE COURSE (ADMIN)
// ==========================================
exports.createCourse = async (req, res) => {
  try {
    const {
      courseName,
      courseCode,
      category,
      description,
      thumbnail,
      duration,
      level,
      prerequisites,
      skills
    } = req.body;

    if (
      !courseName?.trim() ||
      !courseCode?.trim() ||
      !category?.trim() ||
      !description?.trim() ||
      !duration?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required course details"
      });
    }

    const normalizedCode = courseCode.trim().toUpperCase();

    const existingCourse = await Course.findOne({
      courseCode: normalizedCode
    });

    if (existingCourse) {
      return res.status(409).json({
        success: false,
        message: "Course code already exists"
      });
    }

    const selectedLevel = level || "Beginner";

    if (!allowedLevels.includes(selectedLevel)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course level",
        allowedLevels
      });
    }

    const course = await Course.create({
      courseName: courseName.trim(),
      courseCode: normalizedCode,
      category: category.trim(),
      description: description.trim(),
      thumbnail: thumbnail || "",
      duration: duration.trim(),
      level: selectedLevel,
      prerequisites: prerequisites || [],
      skills: skills || [],
      status: "Draft",
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: course
    });

  } catch (error) {
    console.error("Create Course Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 2. GET ALL COURSES
// Admin: All courses
// Student: Published courses only
// ==========================================
exports.getAllCourses = async (req, res) => {
  try {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized user"
      });
    }

    let filter = {};

    if (req.user.role === "student") {
      filter.status = "Published";
    } else if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const courses = await Course.find(filter)
      .populate("createdBy", "name email")
      .sort({ category: 1, courseName: 1 });

    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });

  } catch (error) {
    console.error("Get All Courses Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 3. GET SINGLE COURSE
// ==========================================
exports.getCourseById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const course = await Course.findById(req.params.id)
      .populate("createdBy", "name email");

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    if (
      req.user.role === "student" &&
      course.status !== "Published"
    ) {
      return res.status(403).json({
        success: false,
        message: "This course is not available"
      });
    }

    return res.status(200).json({
      success: true,
      data: course
    });

  } catch (error) {
    console.error("Get Course Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 4. UPDATE COURSE (ADMIN)
// ==========================================
exports.updateCourse = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const allowedFields = [
      "courseName",
      "courseCode",
      "category",
      "description",
      "thumbnail",
      "duration",
      "level",
      "prerequisites",
      "skills"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid course fields provided for update"
      });
    }

    // Validate required text fields when supplied
    const requiredFields = [
      "courseName",
      "courseCode",
      "category",
      "description",
      "duration"
    ];

    for (const field of requiredFields) {
      if (
        updates[field] !== undefined &&
        (typeof updates[field] !== "string" || !updates[field].trim())
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} cannot be empty`
        });
      }
    }

    if (updates.courseCode) {
      updates.courseCode = updates.courseCode.trim().toUpperCase();

      const duplicate = await Course.findOne({
        courseCode: updates.courseCode,
        _id: { $ne: req.params.id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Course code already exists"
        });
      }
    }

    if (updates.level && !allowedLevels.includes(updates.level)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course level",
        allowedLevels
      });
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      data: course
    });

  } catch (error) {
    console.error("Update Course Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 5. DELETE COURSE (ADMIN)
// ==========================================
exports.deleteCourse = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    await course.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully"
    });

  } catch (error) {
    console.error("Delete Course Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// 6. PUBLISH / UNPUBLISH COURSE (ADMIN)
// ==========================================
exports.updateCourseStatus = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course status",
        allowedStatuses
      });
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      {
        new: true,
        runValidators: true
      }
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: `Course ${status.toLowerCase()} successfully`,
      data: course
    });

  } catch (error) {
    console.error("Update Course Status Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
