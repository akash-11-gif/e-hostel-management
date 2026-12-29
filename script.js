// Fixed list of 20 hostel rooms (Block A and Block B)
const ALL_ROOMS = [
  "A-101", "A-102", "A-103", "A-104", "A-105",
  "A-106", "A-107", "A-108", "A-109", "A-110",
  "B-201", "B-202", "B-203", "B-204", "B-205",
  "B-206", "B-207", "B-208", "B-209", "B-210"
];

let allStudents = [];

const form = document.getElementById("hostelForm");
const editIdInput = document.getElementById("editId");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const tableBody = document.getElementById("studentTableBody");
const searchInput = document.getElementById("searchInput");
const feeFilter = document.getElementById("feeFilter");
const message = document.getElementById("message");
const emptyMsg = document.getElementById("emptyMsg");
const roomGrid = document.getElementById("roomGrid");

// 1. Load all students from Python server
function loadStudents() {
  fetch("/api/students")
    .then(function (res) { return res.json(); })
    .then(function (data) {
      allStudents = data;
      updateSummary();
      renderRoomGrid();
      applyFilters();
    });
}

// 2. Update the simple summary bar
function updateSummary() {
  document.getElementById("totalRooms").textContent = ALL_ROOMS.length;
  document.getElementById("occupiedCount").textContent = allStudents.length;
  document.getElementById("availableCount").textContent = ALL_ROOMS.length - allStudents.length;
}

// 3. Draw the 20-room visual map
function renderRoomGrid() {
  roomGrid.innerHTML = "";
  const takenRooms = allStudents.map(function (s) { return s.roomNo.toUpperCase(); });

  ALL_ROOMS.forEach(function (room) {
    const box = document.createElement("div");
    const isTaken = takenRooms.includes(room);

    box.className = "room-box " + (isTaken ? "room-taken" : "room-free");
    box.textContent = room;

    if (!isTaken) {
      box.title = "Click to select " + room;
      box.addEventListener("click", function () {
        document.getElementById("roomNo").value = room;
        document.getElementById("name").focus();
      });
    } else {
      const owner = allStudents.find(function (s) { return s.roomNo.toUpperCase() === room; });
      box.title = "Occupied by " + owner.name;
    }

    roomGrid.appendChild(box);
  });
}

// 4. Filter by search box + fee dropdown
function applyFilters() {
  const text = searchInput.value.toLowerCase();
  const fee = feeFilter.value;

  const filtered = allStudents.filter(function (student) {
    const matchesText =
      student.name.toLowerCase().includes(text) ||
      student.rollNo.toLowerCase().includes(text) ||
      student.roomNo.toLowerCase().includes(text);

    const matchesFee = fee === "All" || student.feeStatus === fee;
    return matchesText && matchesFee;
  });

  renderTable(filtered);
}

// 5. Display rows in the table
function renderTable(list) {
  tableBody.innerHTML = "";

  if (list.length === 0) {
    emptyMsg.style.display = "block";
    return;
  }

  emptyMsg.style.display = "none";

  list.forEach(function (student) {
    const row = document.createElement("tr");
    const badgeClass = student.feeStatus === "Paid" ? "badge-paid" : "badge-pending";

    row.innerHTML =
      "<td>" + student.id + "</td>" +
      "<td>" + student.name + "</td>" +
      "<td>" + student.rollNo + "</td>" +
      "<td>" + student.course + "</td>" +
      "<td>" + student.roomNo + "</td>" +
      "<td><span class='badge " + badgeClass + "'>" + student.feeStatus + "</span></td>" +
      "<td>" +
      "<button class='btn-small btn-edit' onclick='startEdit(" + student.id + ")'>Edit</button>" +
      "<button class='btn-small btn-fee' onclick='toggleFee(" + student.id + ")'>Toggle Fee</button>" +
      "<button class='btn-small btn-delete' onclick='deleteStudent(" + student.id + ")'>Remove</button>" +
      "</td>";

    tableBody.appendChild(row);
  });
}

// 6. Add new student OR update existing student
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const editId = editIdInput.value;
  const studentData = {
    name: document.getElementById("name").value.trim(),
    rollNo: document.getElementById("rollNo").value.trim(),
    course: document.getElementById("course").value,
    roomNo: document.getElementById("roomNo").value.trim().toUpperCase(),
    feeStatus: document.getElementById("feeStatus").value
  };

  const url = editId ? "/api/students/" + editId : "/api/students";
  const method = editId ? "PUT" : "POST";

  fetch(url, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(studentData)
  })
    .then(function (res) {
      return res.json().then(function (data) {
        return { ok: res.ok, data: data };
      });
    })
    .then(function (result) {
      if (!result.ok) {
        showMessage(result.data.error, true);
        return;
      }

      resetForm();
      showMessage(editId ? "Student record updated!" : "Room allotted successfully!", false);
      loadStudents();
    });
});

// 7. Load student data into form for editing
function startEdit(id) {
  const student = allStudents.find(function (s) { return s.id === id; });
  if (!student) return;

  editIdInput.value = student.id;
  document.getElementById("name").value = student.name;
  document.getElementById("rollNo").value = student.rollNo;
  document.getElementById("course").value = student.course;
  document.getElementById("roomNo").value = student.roomNo;
  document.getElementById("feeStatus").value = student.feeStatus;

  formTitle.textContent = "Edit Student (ID: " + student.id + ")";
  submitBtn.textContent = "Update Record";
  cancelBtn.style.display = "inline-block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  form.reset();
  editIdInput.value = "";
  formTitle.textContent = "Allot Hostel Room";
  submitBtn.textContent = "Allot Room";
  cancelBtn.style.display = "none";
}

cancelBtn.addEventListener("click", resetForm);

// 8. Toggle fee status
function toggleFee(id) {
  fetch("/api/students/" + id + "/fee", { method: "PUT" })
    .then(function () { loadStudents(); });
}

// 9. Remove a student
function deleteStudent(id) {
  fetch("/api/students/" + id, { method: "DELETE" })
    .then(function () {
      showMessage("Student removed from hostel.", false);
      loadStudents();
    });
}

function showMessage(text, isError) {
  message.textContent = text;
  message.className = isError ? "message error" : "message";
}

searchInput.addEventListener("input", applyFilters);
feeFilter.addEventListener("change", applyFilters);

// Load initial records
loadStudents();
