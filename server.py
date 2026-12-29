# Slightly more advanced Python backend for e-Hostel Management System (v2)
# Still NO database — saves records into a simple local JSON file (students.json).

from http.server import HTTPServer, SimpleHTTPRequestHandler
import json
import os

DATA_FILE = "students.json"

DEFAULT_STUDENTS = [
    {
        "id": 1,
        "name": "Rahul Sharma",
        "rollNo": "BCA-301",
        "course": "BCA",
        "roomNo": "A-101",
        "feeStatus": "Paid",
    },
    {
        "id": 2,
        "name": "Priya Verma",
        "rollNo": "BCA-302",
        "course": "BCA",
        "roomNo": "A-102",
        "feeStatus": "Pending",
    },
    {
        "id": 3,
        "name": "Aman Kumar",
        "rollNo": "BT-205",
        "course": "B.Tech",
        "roomNo": "B-201",
        "feeStatus": "Paid",
    },
]


def load_students():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    save_students(DEFAULT_STUDENTS)
    return list(DEFAULT_STUDENTS)


def save_students(data):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


students = load_students()


def get_next_id():
    if not students:
        return 1
    return max(s["id"] for s in students) + 1


class HostelHandler(SimpleHTTPRequestHandler):
    def send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", 0))
        return json.loads(self.rfile.read(length).decode("utf-8"))

    # GET /api/students
    def do_GET(self):
        if self.path == "/api/students":
            self.send_json(students)
        else:
            super().do_GET()

    # POST /api/students (add new student)
    def do_POST(self):
        if self.path != "/api/students":
            self.send_json({"error": "Not found"}, 404)
            return

        data = self.read_json_body()
        if not data.get("name") or not data.get("rollNo") or not data.get("roomNo"):
            self.send_json({"error": "Please fill all required fields."}, 400)
            return

        room_no = data["roomNo"].strip().upper()
        for student in students:
            if student["roomNo"].upper() == room_no:
                self.send_json({"error": f"Room {room_no} is already occupied!"}, 400)
                return

        new_student = {
            "id": get_next_id(),
            "name": data["name"].strip(),
            "rollNo": data["rollNo"].strip(),
            "course": data.get("course", "BCA"),
            "roomNo": room_no,
            "feeStatus": data.get("feeStatus", "Pending"),
        }
        students.append(new_student)
        save_students(students)
        self.send_json(new_student, 201)

    # PUT /api/students/<id> (edit student) OR /api/students/<id>/fee (toggle fee)
    def do_PUT(self):
        parts = self.path.strip("/").split("/")

        # Toggle fee status
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "students" and parts[3] == "fee":
            student_id = int(parts[2])
            for student in students:
                if student["id"] == student_id:
                    student["feeStatus"] = "Pending" if student["feeStatus"] == "Paid" else "Paid"
                    save_students(students)
                    self.send_json(student)
                    return
            self.send_json({"error": "Student not found"}, 404)
            return

        # Full edit
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "students":
            student_id = int(parts[2])
            data = self.read_json_body()
            room_no = data.get("roomNo", "").strip().upper()

            for student in students:
                if student["id"] != student_id and student["roomNo"].upper() == room_no:
                    self.send_json({"error": f"Room {room_no} is already occupied!"}, 400)
                    return

            for student in students:
                if student["id"] == student_id:
                    student["name"] = data.get("name", student["name"]).strip()
                    student["rollNo"] = data.get("rollNo", student["rollNo"]).strip()
                    student["course"] = data.get("course", student["course"])
                    student["roomNo"] = room_no or student["roomNo"]
                    student["feeStatus"] = data.get("feeStatus", student["feeStatus"])
                    save_students(students)
                    self.send_json(student)
                    return

            self.send_json({"error": "Student not found"}, 404)
            return

        self.send_json({"error": "Not found"}, 404)

    # DELETE /api/students/<id>
    def do_DELETE(self):
        parts = self.path.strip("/").split("/")
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "students":
            student_id = int(parts[2])
            for i, student in enumerate(students):
                if student["id"] == student_id:
                    students.pop(i)
                    save_students(students)
                    self.send_json({"message": "Deleted"})
                    return
            self.send_json({"error": "Student not found"}, 404)
        else:
            self.send_json({"error": "Not found"}, 404)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8001))
    server = HTTPServer(("0.0.0.0", port), HostelHandler)
    print(f"e-Hostel v2 running on port {port}")
    print("Press Ctrl+C to stop.")
    server.serve_forever()
