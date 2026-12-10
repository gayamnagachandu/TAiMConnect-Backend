
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Course = require("../models/Course");
const itCourseCatalog = require("../data/itCourseCatalog");

const seedITCourses = async () => {
  try {
    await connectDB();

    const createdCourses = [];
    const skippedCourses = [];

    for (const categoryGroup of itCourseCatalog) {
      for (const course of categoryGroup.courses) {
        const [
          courseName,
          courseCode,
          description,
          duration
        ] = course;

        const existingCourse = await Course.findOne({ courseCode });

        if (existingCourse) {
          skippedCourses.push(courseCode);
          continue;
        }

        const newCourse = await Course.create({
          courseName,
          courseCode,
          category: categoryGroup.category,
          description,
          duration,
          level: "Beginner",
          prerequisites: [],
          skills: [],
          status: "Draft"
        });

        createdCourses.push(newCourse.courseCode);

        console.log(`Created: ${courseName}`);
      }
    }

    console.log("\n========== IT COURSE CATALOG IMPORT ==========");
    console.log("New courses inserted:", createdCourses.length);
    console.log("Existing courses skipped:", skippedCourses.length);
    console.log("Total categories:", itCourseCatalog.length);
    console.log("==============================================");

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error("IT Course Catalog Import Failed:", error.message);

    await mongoose.disconnect();
    process.exit(1);
  }
};

seedITCourses();
