// ==========================================
// AGRILENSE - MAIN DASHBOARD JAVASCRIPT
// ==========================================

const API = "https://agrilense-rrgj.onrender.com";

const userId = localStorage.getItem("user_id");


// ==========================================
// AUTHENTICATION
// ==========================================

if (!userId || localStorage.getItem("loggedIn") !== "true") {
    window.location.href = "login.html";
}

const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", function () {

    localStorage.removeItem("user_id");
    localStorage.removeItem("loggedIn");

    window.location.href = "login.html";

});


// ==========================================
// IMAGE UPLOAD
// ==========================================

const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const analyzeBtn = document.getElementById("analyzebtn");
const loading = document.getElementById("loading");

const resultSection = document.getElementById("resultSection");

const diseaseResult = document.getElementById("diseaseresult");
const suggestionResult = document.getElementById("suggestionrel");
const confidenceResult = document.getElementById("confidencerel");
const confidenceBar = document.getElementById("confidenceBar");

const resetBtn = document.getElementById("resetbtn");


imageInput.addEventListener("change", function () {

    const file = imageInput.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        imageInput.value = "";
        return;
    }

    imagePreview.src = URL.createObjectURL(file);
    imagePreview.style.display = "block";

    document.querySelector(".uploadbox h3").textContent = file.name;

    resultSection.style.display = "none";

});


// ==========================================
// CROP IMAGE ANALYSIS
// ==========================================

analyzeBtn.addEventListener("click", async function () {

    const file = imageInput.files[0];

    if (!file) {
        alert("Please upload a crop image first.");
        return;
    }

    if (!userId) {
        alert("Please login again.");
        window.location.href = "login.html";
        return;
    }

    const formData = new FormData();

    formData.append("image", file);
    formData.append("user_id", userId);

    loading.style.display = "block";

    analyzeBtn.textContent = "Analyzing...";
    analyzeBtn.disabled = true;

    try {

        const response = await fetch(`${API}/analyze`, {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || data.message || "Analysis failed.");
        }

        console.log("AI RESULT:", data);

        diseaseResult.textContent = data.disease;
        suggestionResult.textContent = data.suggestion;
        confidenceResult.textContent = data.confidence;

        confidenceBar.style.width = data.confidence;

        resultSection.style.display = "block";

        resultSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        await loadHistory();
        await loadDashboardStats();
        await loadDiseaseChart();

    } catch (error) {

        console.error("Analysis Error:", error);

        alert(error.message || "Something went wrong.");

    } finally {

        loading.style.display = "none";

        analyzeBtn.textContent = "Analyze Crop";
        analyzeBtn.disabled = false;

    }

});


// ==========================================
// RESET ANALYSIS
// ==========================================

resetBtn.addEventListener("click", function () {

    resultSection.style.display = "none";

    imagePreview.src = "";
    imagePreview.style.display = "none";

    imageInput.value = "";

    document.querySelector(".uploadbox h3").textContent =
        "Upload Crop Image";

    confidenceBar.style.width = "0%";

});


// ==========================================
// PREDICTION HISTORY
// ==========================================

async function loadHistory() {

    try {

        const response = await fetch(
            `${API}/history?user_id=${encodeURIComponent(userId)}`
        );

        if (!response.ok) {
            throw new Error("Failed to load prediction history.");
        }

        const history = await response.json();

        const container = document.getElementById("historyContainer");

        container.replaceChildren();

        if (history.length === 0) {

            const emptyMessage = document.createElement("div");

            emptyMessage.className = "empty-history";

            emptyMessage.innerHTML = `
                <div>📜</div>
                <h3>No predictions yet</h3>
                <p>Your crop analysis history will appear here.</p>
            `;

            container.appendChild(emptyMessage);

            return;

        }

        history.forEach(item => {

            const isHealthy = item.disease.toLowerCase().includes("healthy");

            const historyItem = document.createElement("div");

            historyItem.className =
                `history-item ${isHealthy ? "healthy" : "diseased"}`;

            const icon = document.createElement("div");
            icon.className = "history-icon";
            icon.textContent = isHealthy ? "🌱" : "⚠️";

            const info = document.createElement("div");
            info.className = "history-info";

            const title = document.createElement("h3");
            title.textContent = item.disease;

            const suggestion = document.createElement("p");
            suggestion.textContent = item.suggestion;

            const time = document.createElement("small");
            time.textContent = `🕒 ${item.time}`;

            info.append(title, suggestion, time);

            const confidence = document.createElement("div");
            confidence.className = "history-confidence";

            const confidenceLabel = document.createElement("span");
            confidenceLabel.textContent = "Confidence";

            const confidenceValue = document.createElement("strong");
            confidenceValue.textContent = item.confidence;

            confidence.append(confidenceLabel, confidenceValue);

            historyItem.append(icon, info, confidence);

            container.appendChild(historyItem);

        });

    } catch (error) {

        console.error("History Error:", error);

    }

}


// ==========================================
// DASHBOARD STATISTICS
// ==========================================

async function loadDashboardStats() {

    try {

        const response = await fetch(
            `${API}/history?user_id=${encodeURIComponent(userId)}`
        );

        if (!response.ok) {
            throw new Error("Failed to fetch dashboard statistics.");
        }

        const history = await response.json();

        const total = history.length;

        const healthy = history.filter(item =>
            item.disease.toLowerCase().includes("healthy")
        ).length;

        const diseased = total - healthy;

        let averageConfidence = 0;

        if (total > 0) {

            const values = history.map(item =>
                parseFloat(item.confidence)
            );

            averageConfidence =
                values.reduce((sum, value) => sum + value, 0) / total;

        }

        document.getElementById("totalPredictions").textContent = total;

        document.getElementById("healthyPredictions").textContent = healthy;

        document.getElementById("diseasedPredictions").textContent = diseased;

        document.getElementById("averageConfidence").textContent =
            averageConfidence.toFixed(1) + "%";

    } catch (error) {

        console.error("Dashboard Stats Error:", error);

    }

}


// ==========================================
// DISEASE ANALYTICS CHART
// ==========================================

let diseaseChartInstance = null;

async function loadDiseaseChart() {

    try {

        const response = await fetch(
            `${API}/history?user_id=${encodeURIComponent(userId)}`
        );

        if (!response.ok) {
            throw new Error("Failed to load disease analytics.");
        }

        const history = await response.json();

        const diseaseCounts = {};

        history.forEach(item => {

            const disease = item.disease;

            diseaseCounts[disease] =
                (diseaseCounts[disease] || 0) + 1;

        });

        const labels = Object.keys(diseaseCounts);
        const values = Object.values(diseaseCounts);

        const chartCanvas = document.getElementById("diseaseChart");

        if (!chartCanvas) return;

        if (diseaseChartInstance) {
            diseaseChartInstance.destroy();
        }

        diseaseChartInstance = new Chart(chartCanvas, {

            type: "doughnut",

            data: {
                labels: labels,

                datasets: [{
                    label: "Predictions",
                    data: values
                }]
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }

            }

        });

    } catch (error) {

        console.error("Disease Chart Error:", error);

    }

}


// ==========================================
// WEATHER INTEGRATION
// ==========================================

async function loadWeather() {

    const condition = document.getElementById("weatherCondition");
    const location = document.getElementById("weatherLocation");

    if (!navigator.geolocation) {

        condition.textContent = "Geolocation not supported";
        return;

    }

    navigator.geolocation.getCurrentPosition(

        async function (position) {

            try {

                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                const response = await fetch(
                    `${API}/weather?latitude=${latitude}&longitude=${longitude}`
                );

                if (!response.ok) {
                    throw new Error("Weather request failed.");
                }

                const data = await response.json();

                location.textContent = "Current location";

                document.getElementById("temperature").textContent =
                    data.temperature + "°C";

                condition.textContent = data.condition;

                document.getElementById("humidity").textContent =
                    data.humidity + "%";

                document.getElementById("rainChance").textContent =
                    data.rainChance + "%";

                document.getElementById("windSpeed").textContent =
                    data.windSpeed + " km/h";

                document.getElementById("weatherIcon").textContent =
                    data.icon;

            } catch (error) {

                console.error("Weather Error:", error);

                condition.textContent = "Weather unavailable";

            }

        },

        function (error) {

            console.error("Location Error:", error);

            location.textContent = "Location unavailable";

            condition.textContent = "Allow location permission";

        }

    );

}


// ==========================================
// AI FARMING ASSISTANT
// ==========================================

const chatbotCard = document.getElementById("chatbotCard");

const closeChatbot = document.getElementById("closeChatbot");

const chatbotInput = document.getElementById("chatbotInput");

const sendChatbotMessage =
    document.getElementById("sendChatbotMessage");

const chatbotMessages =
    document.getElementById("chatbotMessages");

const assistantLink = document.querySelector(
    '.sidebar-nav a[href="#chatbotCard"]'
);


function openChatbot() {

    chatbotCard.style.display = "block";

    chatbotCard.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    chatbotInput.focus();

}


if (assistantLink) {

    assistantLink.addEventListener("click", function (event) {

        event.preventDefault();

        openChatbot();

    });

}


closeChatbot.addEventListener("click", function () {

    chatbotCard.style.display = "none";

});


function addChatMessage(message, className) {

    const messageElement = document.createElement("div");

    messageElement.className = className;

    messageElement.textContent = message;

    chatbotMessages.appendChild(messageElement);

    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;

}


async function sendMessage() {

    const message = chatbotInput.value.trim();

    if (!message) return;

    addChatMessage(message, "user-message");

    chatbotInput.value = "";

    sendChatbotMessage.disabled = true;

    try {

        const response = await fetch(`${API}/chat`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.response || "Assistant unavailable.");
        }

        addChatMessage(data.response, "bot-message");

    } catch (error) {

        console.error("Chatbot Error:", error);

        addChatMessage(
            error.message || "Unable to connect to the assistant.",
            "bot-message"
        );

    } finally {

        sendChatbotMessage.disabled = false;

    }

}


sendChatbotMessage.addEventListener("click", sendMessage);

chatbotInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        sendMessage();
    }

});


// ==========================================
// CAMERA SCANNER
// ==========================================

const cameraBtn = document.getElementById("cameraBtn");

const cameraContainer = document.getElementById("cameraContainer");

const cameraVideo = document.getElementById("cameraVideo");

const captureBtn = document.getElementById("captureBtn");

const cameraCanvas = document.getElementById("cameraCanvas");

let cameraStream = null;


cameraBtn.addEventListener("click", async function () {

    try {

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Camera access is not supported by this browser.");
        }

        cameraStream = await navigator.mediaDevices.getUserMedia({

            video: {
                facingMode: "environment"
            },

            audio: false

        });

        cameraVideo.srcObject = cameraStream;

        cameraContainer.style.display = "block";

        cameraBtn.textContent = "📷 Camera Active";

    } catch (error) {

        console.error("Camera Error:", error);

        alert(error.message || "Unable to access camera.");

    }

});


function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => track.stop());

        cameraStream = null;

    }

    cameraVideo.srcObject = null;

    cameraContainer.style.display = "none";

    cameraBtn.textContent = "📷 Open Camera";

}


captureBtn.addEventListener("click", function () {

    if (!cameraStream) {

        alert("Please open the camera first.");

        return;

    }

    const context = cameraCanvas.getContext("2d");

    cameraCanvas.width = cameraVideo.videoWidth;
    cameraCanvas.height = cameraVideo.videoHeight;

    context.drawImage(
        cameraVideo,
        0,
        0,
        cameraCanvas.width,
        cameraCanvas.height
    );

    cameraCanvas.toBlob(function (blob) {

        if (!blob) {

            alert("Unable to capture image.");

            return;

        }

        const file = new File(
            [blob],
            "camera-capture.jpg",
            {
                type: "image/jpeg"
            }
        );

        const dataTransfer = new DataTransfer();

        dataTransfer.items.add(file);

        imageInput.files = dataTransfer.files;

        imagePreview.src = URL.createObjectURL(file);

        imagePreview.style.display = "block";

        document.querySelector(".uploadbox h3").textContent =
            "Camera capture ready";

        resultSection.style.display = "none";

        analyzeBtn.disabled = false;

        analyzeBtn.textContent = "Analyze Crop";

        stopCamera();

        analyzeBtn.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }, "image/jpeg");

});


// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

loadHistory();

loadDashboardStats();

loadDiseaseChart();

loadWeather();