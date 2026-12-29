const express = require("express");

const app = express();
const PORT = 3000;

app.use(express.json());

// Sample Data
let students = [
    { id: 1, name: "Trupti", course: "BCA" },
    { id: 2, name: "Anjali ", course: "BCA" }
];

// CREATE - Add Student
app.post("/students", (req, res) => {
    const newStudent = {
        id: Date.now(),
        name: req.body.name,
        course: req.body.course
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        data: newStudent
    });
});

// READ - Get All Students
app.get("/students", (req, res) => {
    res.json(students);
});

// READ - Get Student By ID
app.get("/students/:id", (req, res) => {
    const student = students.find(
        s => s.id === Number(req.params.id)
    );

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.json(student);
});

  // UPDATE - Update Student
app.put("/students/:id", (req, res) => {
    const id = Number(req.params.id);

    const student = students.find(s => s.id === id);

    if (!student) {
        return res.status(404).send("Student Not Found");
    }

    student.name = req.body.name;
    student.course = req.body.course;

    res.json({
        message: "Student Updated Successfully",
        student
    });
});

// DELETE - Delete Student
app.delete("/students/:id", (req, res) => {
    const id = Number(req.params.id);

    students = students.filter(s => s.id !== id);

    res.send("Student Deleted Successfully");
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});