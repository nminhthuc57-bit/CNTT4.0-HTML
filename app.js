const video = document.getElementById("video");
const modelStatus = document.getElementById("modelStatus");
const cameraMessage = document.getElementById("cameraMessage");
const recognitionResult = document.getElementById("recognitionResult");
const startCameraButton = document.getElementById("startCamera");
const stopCameraButton = document.getElementById("stopCamera");
const registerButton = document.getElementById("registerFace");

const MODEL_URL = "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";
const PEOPLE_KEY = "face_attendance_people_v1";
const ATTENDANCE_KEY = "face_attendance_records_v1";

let modelsReady = false;
let cameraStream = null;
let scanTimer = null;
let people = loadData(PEOPLE_KEY);
let attendance = loadData(ATTENDANCE_KEY);
let isScanning = false;

function loadData(key) {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); }
  catch { return []; }
}
function saveData() {
  localStorage.setItem(PEOPLE_KEY, JSON.stringify(people));
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(attendance));
}
function setStatus(message, good = false) {
  modelStatus.textContent = message;
  modelStatus.style.background = good ? "#166534" : "#334155";
}

async function loadModels() {
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
    ]);
    modelsReady = true;
    setStatus("Mô hình đã sẵn sàng", true);
    registerButton.disabled = !cameraStream;
  } catch (error) {
    console.error(error);
    setStatus("Không tải được mô hình");
    alert("Không tải được mô hình nhận diện. Hãy kiểm tra Internet rồi tải lại trang.");
  }
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("Trình duyệt không hỗ trợ camera. Hãy mở trang bằng VS Code Live Server hoặc localhost.");
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    video.srcObject = cameraStream;
    cameraMessage.hidden = true;
    startCameraButton.disabled = true;
    stopCameraButton.disabled = false;
    registerButton.disabled = !modelsReady;
    recognitionResult.textContent = "Camera đã bật. Đang chờ nhận diện...";
    if (modelsReady) beginScanning();
  } catch (error) {
    console.error(error);
    alert("Không mở được camera. Hãy cấp quyền Camera cho trình duyệt.");
  }
}

function stopCamera() {
  if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
  cameraStream = null;
  video.srcObject = null;
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = null;
  isScanning = false;
  cameraMessage.hidden = false;
  startCameraButton.disabled = false;
  stopCameraButton.disabled = true;
  registerButton.disabled = true;
  recognitionResult.textContent = "Camera đã tắt";
}

async function getCurrentDescriptor() {
  if (!modelsReady || !cameraStream) throw new Error("Hãy tải mô hình và bật camera trước.");
  const detection = await faceapi.detectSingleFace(
    video, new faceapi.TinyFaceDetectorOptions()
  ).withFaceLandmarks().withFaceDescriptor();
  if (!detection) throw new Error("Chưa tìm thấy khuôn mặt. Hãy nhìn thẳng camera.");
  return Array.from(detection.descriptor);
}

async function registerFace() {
  const name = document.getElementById("personName").value.trim();
  if (!name) return alert("Bạn hãy nhập họ và tên trước.");
  try {
    const descriptor = await getCurrentDescriptor();
    const duplicate = people.some(person =>
      faceapi.euclideanDistance(new Float32Array(person.descriptor), new Float32Array(descriptor)) < 0.48
    );
    if (duplicate) return alert("Khuôn mặt này có thể đã được đăng ký. Hãy kiểm tra danh sách.");
    people.push({ id: Date.now(), name, descriptor });
    saveData();
    renderPeople();
    document.getElementById("personName").value = "";
    alert("Đăng ký khuôn mặt thành công!");
  } catch (error) { alert(error.message); }
}

function beginScanning() {
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = setInterval(scanFace, 1200);
}

async function scanFace() {
  if (isScanning || !cameraStream || !modelsReady || video.readyState < 2) return;
  isScanning = true;
  try {
    const detection = await faceapi.detectSingleFace(
      video, new faceapi.TinyFaceDetectorOptions()
    ).withFaceLandmarks().withFaceDescriptor();
    if (!detection) {
      recognitionResult.textContent = "Chưa tìm thấy khuôn mặt";
      return;
    }
    if (people.length === 0) {
      recognitionResult.textContent = "Chưa có dữ liệu khuôn mặt. Hãy đăng ký trước.";
      return;
    }
    const labeled = people.map(person => new faceapi.LabeledFaceDescriptors(
      String(person.id), [new Float32Array(person.descriptor)]
    ));
    const matcher = new faceapi.FaceMatcher(labeled, 0.50);
    const best = matcher.findBestMatch(detection.descriptor);
    if (best.label === "unknown") {
      recognitionResult.textContent = "Không nhận diện được người này";
      return;
    }
    const person = people.find(item => String(item.id) === best.label);
    if (person) {
      const recorded = markAttendance(person);
      recognitionResult.textContent = recorded
        ? `Đã điểm danh: ${person.name}`
        : `${person.name} đã điểm danh hôm nay`;
      renderAttendance();
    }
  } catch (error) {
    console.error(error);
    recognitionResult.textContent = "Có lỗi khi nhận diện";
  } finally { isScanning = false; }
}

function markAttendance(person) {
  const now = new Date();
  const date = now.toLocaleDateString("vi-VN");
  const already = attendance.some(row => row.personId === person.id && row.date === date);
  if (already) return false;
  attendance.unshift({
    personId: person.id,
    name: person.name,
    date,
    time: now.toLocaleTimeString("vi-VN")
  });
  saveData();
  return true;
}

function renderPeople() {
  const list = document.getElementById("peopleList");
  document.getElementById("peopleCount").textContent = `(${people.length})`;
  list.innerHTML = "";
  if (!people.length) {
    list.innerHTML = "<li>Chưa có người đăng ký.</li>";
    return;
  }
  people.forEach(person => {
    const li = document.createElement("li");
    li.textContent = person.name;
    const remove = document.createElement("button");
    remove.textContent = "Xóa";
    remove.className = "secondary";
    remove.style.marginLeft = "10px";
    remove.style.padding = "5px 9px";
    remove.addEventListener("click", () => {
      if (confirm(`Xóa dữ liệu khuôn mặt của ${person.name}?`)) {
        people = people.filter(item => item.id !== person.id);
        saveData(); renderPeople();
      }
    });
    li.appendChild(remove);
    list.appendChild(li);
  });
}

function renderAttendance() {
  const tbody = document.getElementById("attendanceList");
  tbody.innerHTML = "";
  if (!attendance.length) {
    tbody.innerHTML = '<tr><td colspan="3" class="empty">Chưa có dữ liệu điểm danh</td></tr>';
    return;
  }
  attendance.forEach(row => {
    const tr = document.createElement("tr");
    [row.name, row.date, row.time].forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

function exportCsv() {
  if (!attendance.length) return alert("Chưa có dữ liệu để xuất.");
  const rows = [["Họ tên", "Ngày", "Giờ"], ...attendance.map(r => [r.name, r.date, r.time])];
  const csv = "\uFEFF" + rows.map(row => row.map(value =>
    `"${String(value).replaceAll('"', '""')}"`
  ).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url; link.download = "danh-sach-diem-danh.csv"; link.click();
  URL.revokeObjectURL(url);
}

startCameraButton.addEventListener("click", startCamera);
stopCameraButton.addEventListener("click", stopCamera);
registerButton.addEventListener("click", registerFace);
document.getElementById("exportCsv").addEventListener("click", exportCsv);
document.getElementById("clearAttendance").addEventListener("click", () => {
  if (confirm("Bạn có chắc muốn xóa toàn bộ lịch sử điểm danh?")) {
    attendance = []; saveData(); renderAttendance();
  }
});

renderPeople();
renderAttendance();
loadModels();
window.addEventListener("beforeunload", stopCamera);
