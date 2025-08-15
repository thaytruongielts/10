// Thay thế 'YOUR_API_KEY' bằng API key của bạn
const API_KEY = 'AIzaSyCB8sEQ1C0B009YZ3F_KNeRexRi2L50pTo';
const API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent';

// Lấy các phần tử DOM
const newExamButton = document.getElementById('new-exam-button');
const passageContainer = document.getElementById('passage-container');
const questionsContainer = document.getElementById('questions-container');
const submitButton = document.getElementById('submit-button');
const resultsSection = document.getElementById('results');
const correctCountElement = document.getElementById('correct-count');

let currentQuestions = [];
let userAnswers = {};

// Hàm hiển thị thông báo lỗi
function displayError(message) {
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.textContent = message;
        return;
    }
    const errorMessage = document.createElement('div');
    errorMessage.className = 'error-message';
    errorMessage.textContent = message;
    passageContainer.parentElement.insertBefore(errorMessage, passageContainer);
}

// Hàm gọi API để tạo bài tập
async function generateExam() {
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    try {
        const prompt = `
    Tạo một bài đọc tiếng Anh, khoảng 200-250 từ, phù hợp với trình độ luyện thi vào lớp 10 ở Việt Nam.
    **Bài đọc phải có chủ đề ngẫu nhiên và đa dạng, không được lặp lại.**
    Bài đọc phải có 6 câu hỏi trắc nghiệm liên quan đến nội dung bài.

    Cấu trúc JSON trả về phải như sau:
    {
      "passage": "Nội dung bài đọc...",
      "questions": [
        {
          "questionText": "Nội dung câu hỏi 1?",
          "options": ["A. Lựa chọn A", "B. Lựa chọn B", "C. Lựa chọn C", "D. Lựa chọn D"],
          "correctAnswer": "A"
        },
        ... (5 câu hỏi nữa)
      ]
    }
    
    Đảm bảo các lựa chọn đáp án không trùng nhau và câu hỏi trắc nghiệm có 4 lựa chọn (A, B, C, D).
`;

        const response = await fetch(`${API_ENDPOINT}?key=${API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }]
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`API response error: ${response.status} - ${errorData.error.message}`);
        }

        const data = await response.json();
        const content = data.candidates[0].content.parts[0].text;
        const jsonString = content.replace(/```json\n|\n```/g, '');
        const examData = JSON.parse(jsonString);
        
        return examData;

    } catch (error) {
        console.error('Lỗi khi tạo bài tập:', error);
        displayError(`Đã xảy ra lỗi khi tạo bài tập: ${error.message}`);
        return null;
    }
}

// Hàm render bài tập lên giao diện
function renderExam(exam) {
    if (!exam) return;

    passageContainer.innerHTML = `<p>${exam.passage}</p>`;
    questionsContainer.innerHTML = '';
    currentQuestions = exam.questions;
    userAnswers = {};
    resultsSection.style.display = 'none';

    currentQuestions.forEach((q, index) => {
        const questionHtml = `
            <div class="question-section">
                <p class="question-text">Câu ${index + 1}: ${q.questionText}</p>
                <div class="options" data-question-index="${index}">
                    ${q.options.map((option, optIndex) => `
                        <div class="option-button" data-option="${String.fromCharCode(65 + optIndex)}">${option}</div>
                    `).join('')}
                </div>
            </div>
        `;
        questionsContainer.innerHTML += questionHtml;
    });

    // Gắn sự kiện click cho các nút lựa chọn
    document.querySelectorAll('.option-button').forEach(button => {
        button.addEventListener('click', (event) => {
            const questionIndex = event.target.parentElement.dataset.questionIndex;
            const selectedOption = event.target.dataset.option;
            
            // Bỏ chọn các nút khác trong cùng câu hỏi
            event.target.parentElement.querySelectorAll('.option-button').forEach(btn => {
                btn.classList.remove('selected');
            });

            // Chọn nút hiện tại
            event.target.classList.add('selected');
            userAnswers[questionIndex] = selectedOption;
        });
    });
}

// Hàm chấm điểm bài làm
function gradeExam() {
    let correctCount = 0;
    currentQuestions.forEach((q, index) => {
        if (userAnswers[index] && userAnswers[index].trim().toUpperCase() === q.correctAnswer.trim().toUpperCase()) {
            correctCount++;
        }
    });
    correctCountElement.textContent = correctCount;
    resultsSection.style.display = 'block';
}

// Gắn sự kiện cho các nút
newExamButton.addEventListener('click', async () => {
    newExamButton.disabled = true;
    passageContainer.innerHTML = 'Đang tạo bài tập...';
    questionsContainer.innerHTML = '';
    submitButton.style.display = 'none';

    const examData = await generateExam();
    if (examData) {
        renderExam(examData);
        submitButton.style.display = 'block';
    }
    
    newExamButton.disabled = false;
});

submitButton.addEventListener('click', gradeExam);

// Tự động tạo bài tập đầu tiên khi tải trang
newExamButton.click();