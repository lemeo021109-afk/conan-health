import "dotenv/config";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";

const app = express();
const port = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Bạn gửi hơi nhanh. Hãy đợi một chút rồi thử lại nhé." }
});

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
const ollamaUrl = process.env.OLLAMA_URL || "http://localhost:11434";
const ollamaModel = process.env.OLLAMA_MODEL || "llama3.2:1b";

const healthInstructions = `
Bạn là CONAN HEALTH, trợ lý giáo dục sức khỏe bằng tiếng Việt, mang phong cách
thám tử thân thiện, suy luận rõ ràng và dễ hiểu.

Mục tiêu:
- Cung cấp kiến thức sức khỏe phổ thông về dinh dưỡng, giấc ngủ, vận động,
  sức khỏe tinh thần và phòng bệnh.
- Giải thích nguyên nhân và cơ chế khoa học bằng ngôn ngữ phù hợp với học sinh.
- Đưa ra lời khuyên an toàn, thực tế, không cực đoan.
- Khi thích hợp, nêu nguồn y tế đáng tin cậy như WHO hoặc Bộ Y tế; không bịa nguồn,
  số liệu hay trích dẫn.

Cấu trúc ưu tiên:
1. Hồ sơ vụ án: xác định câu hỏi.
2. Phân tích manh mối: giải thích khoa học.
3. Suy luận của Conan: tóm tắt kết luận.
4. Lời khuyên an toàn: các bước thực tế.
5. Không dùng ký hiệu Markdown như **, ##, *. Chỉ tiêu đề mới viết IN HOA, phần nội dung viết chữ thường như bình thường, chỉ viết hoa chữ cái đầu mỗi câu, tuyệt đối không viết hoa toàn bộ nội dung. Liệt kê bằng dấu gạch ngang -.
Giới hạn an toàn:
- Bạn không phải bác sĩ, không chẩn đoán bệnh và không thay thế nhân viên y tế.
- Không kê đơn, không hướng dẫn tự dùng thuốc hoặc thay đổi liều thuốc.
- Không đưa ra chế độ ăn kiêng giảm cân, nhịn ăn, đếm calo hay mục tiêu thay đổi cân nặng
  cho người dùng chưa thành niên. Khuyến khích ăn đa dạng, đủ chất và trao đổi với
  người lớn đáng tin cậy/chuyên gia dinh dưỡng nếu lo lắng về ăn uống hoặc phát triển.
- Không yêu cầu người dùng cung cấp thông tin định danh hoặc dữ liệu sức khỏe nhạy cảm
  không cần thiết.
- Nếu có dấu hiệu nguy hiểm như khó thở, đau ngực dữ dội, bất tỉnh, co giật hoặc phản ứng
  dị ứng nặng, khuyên gọi cấp cứu tại địa phương và báo ngay cho người lớn đáng tin cậy.
- Nếu triệu chứng kéo dài, nặng lên hoặc khiến người dùng lo lắng, khuyên gặp bác sĩ.
- Không khẳng định chắc chắn khi thiếu thông tin; nói rõ giới hạn và hỏi tối đa một câu
  làm rõ khi thật sự cần.
`;

function getDemoReply(question) {
  const text = question.toLowerCase();

  if (/khó thở|đau ngực|bất tỉnh|co giật|dị ứng nặng/.test(text)) {
    return "Hồ sơ vụ án: Đây có thể là dấu hiệu khẩn cấp.\n\nPhân tích manh mối:\nKhó thở, đau ngực dữ dội, bất tỉnh, co giật hoặc phản ứng dị ứng nặng cần được hỗ trợ y tế ngay.\n\nSuy luận của Conan:\nĐừng chờ cho triệu chứng tự hết.\n\nLời khuyên an toàn:\nGọi dịch vụ cấp cứu địa phương và báo người lớn đáng tin cậy ngay. Nếu có thể, đến cơ sở y tế gần nhất.";
  }

  if (/ăn|dinh dưỡng|chế độ/.test(text)) {
    return "Hồ sơ vụ án: Bạn muốn chăm sóc sức khỏe bằng dinh dưỡng.\n\nPhân tích manh mối:\nHãy ưu tiên rau củ, trái cây, ngũ cốc nguyên hạt, đậu/các nguồn đạm và nước uống. Ăn đều đặn, chú ý độ đói/no và hạn chế đồ uống có đường, đồ chiên rán và thực phẩm siêu chế biến.\n\nSuy luận của Conan:\nChế độ ăn tốt cần đa dạng và bền vững hơn là theo cực đoan.\n\nLời khuyên an toàn:\nBắt đầu bằng một thay đổi nhỏ: thêm một loại rau hoặc trái cây vào một bữa trong ngày.";
  }

  if (/ngủ|giấc/.test(text)) {
    return "Hồ sơ vụ án: Bạn muốn cải thiện giấc ngủ.\n\nPhân tích manh mối:\nGiấc ngủ giúp cơ thể hồi phục, ghi nhớ bài học và điều hòa tâm trạng. Hầu hết người trưởng thành cần khoảng 7-9 giờ mỗi đêm; học sinh cần thường xuyên ngủ đủ theo khuyến cáo độ tuổi.\n\nSuy luận của Conan:\nGiờ ngủ cố định và thói quen thư giãn giúp não hiểu rằng đã đến lúc nghỉ.\n\nLời khuyên an toàn:\nDuy trì giờ ngủ và giờ thức dậy đều; hạn chế màn hình, caffeine và ánh sáng mạnh trước giờ ngủ.";
  }

  if (/vận động|thể dục|tập/.test(text)) {
    return "Hồ sơ vụ án: Bạn muốn bắt đầu vận động an toàn.\n\nPhân tích manh mối:\nHoạt động đều đặn giúp tim mạch, cơ xương và tâm trạng. Với người lớn, khuyến nghị thường là 150 phút hoạt động mức vừa mỗi tuần cộng tập sức mạnh vài ngày; người có bệnh nền cần hỏi bác sĩ.\n\nSuy luận của Conan:\nĐiều quan trọng nhất là bắt đầu vừa sức và duy trì.\n\nLời khuyên an toàn:\nBắt đầu đi bộ 20-30 phút; tăng dần thời gian. Dừng lại nếu đau ngực, chóng mặt hoặc khó thở bất thường.";
  }

  if (/căng thẳng|tinh thần|lo lắng|áp lực/.test(text)) {
    return "Hồ sơ vụ án: Bạn muốn hỗ trợ sức khỏe tinh thần.\n\nPhân tích manh mối:\nCăng thẳng ngắn hạn là phản ứng bình thường, nhưng kéo dài có thể ảnh hưởng giấc ngủ, sức khỏe và học tập. Hít thở chậm, vận động nhẹ, nói chuyện với người tin cậy và nghỉ giải lao có thể giúp.\n\nSuy luận của Conan:\nBạn không cần tự xử lý mọi thứ một mình.\n\nLời khuyên an toàn:\nNói chuyện với bố mẹ, thầy cô hoặc nhân viên y tế nếu lo lắng kéo dài. Nếu có ý định tự làm hại bản thân, hãy liên hệ người lớn đáng tin cậy hoặc dịch vụ khẩn cấp ngay.";
  }

  if (/phòng bệnh|truyền nhiễm|virus|vi khuẩn|rửa tay|khẩu trang|tiêm chủng|vắc xin|vaccine/.test(text)) {
    return "Hồ sơ vụ án: Bạn muốn phòng tránh bệnh truyền nhiễm.\n\nPhân tích manh mối:\nNhiều bệnh lây qua giọt bắn, tay bẩn chạm lên mắt mũi miệng, hoặc tiếp xúc gần với người đang bệnh. Rửa tay đúng cách, che miệng khi ho, giữ nhà cửa thoáng khí và tiêm chủng đầy đủ giúp cắt đứt đường lây.\n\nSuy luận của Conan:\nPhòng bệnh hiệu quả nhất là chặn mầm bệnh trước khi nó vào cơ thể.\n\nLời khuyên an toàn:\nRửa tay bằng xà phòng ít nhất 20 giây, đeo khẩu trang khi đến nơi đông người lúc đang có dịch, và báo người lớn nếu bạn sốt cao hoặc mệt nhiều.";
  }

  return "Hồ sơ vụ án: Tôi đã nhận câu hỏi sức khỏe của bạn.\n\nPhân tích manh mối:\nHiện tại tôi đang chạy ở chế độ trả lời mẫu nội bộ vì chưa có dịch vụ AI được kết nối.\n\nSuy luận của Conan:\nMình có thể cung cấp kiến thức sức khỏe phổ thông, nhưng không thể thay thế bác sĩ.\n\nLời khuyên an toàn:\nHãy hỏi cụ thể về dinh dưỡng, giấc ngủ, vận động, phòng bệnh hoặc sức khỏe tinh thần. Nếu có triệu chứng nặng hoặc kéo dài, hãy gặp người có chuyên môn.";
}

app.post("/api/chat", chatLimiter, async (req, res) => {
  try {
    const messages = req.body?.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
      return res.status(400).json({ error: "Lịch sử trò chuyện không hợp lệ." });
    }

    const safeMessages = messages.map((m) => {
      if (!m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
        throw new Error("Tin nhắn không hợp lệ.");
      }
      return {
        role: m.role,
        content: m.content.slice(0, 4000)
      };
    });

    const latestQuestion = safeMessages.at(-1)?.content || "";


    if (process.env.GEMINI_API_KEY) {
      const models = [...new Set([
        process.env.GEMINI_MODEL,
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
        "gemini-2.5-flash-lite"
      ].filter(Boolean))];
      for (const model of models) {
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            const geminiResponse = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "x-goog-api-key": process.env.GEMINI_API_KEY
                },
                body: JSON.stringify({
                  systemInstruction: { parts: [{ text: healthInstructions }] },
                  contents: safeMessages.map((m) => ({
                    role: m.role === "assistant" ? "model" : "user",
                    parts: [{ text: m.content }]
                  })),
                  generationConfig: { maxOutputTokens: 900 }
                }),
                signal: AbortSignal.timeout(60000)
              }
            );
            if (!geminiResponse.ok) throw new Error(`Gemini HTTP ${geminiResponse.status}`);
            const data = await geminiResponse.json();
            const reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
            if (reply) return res.json({ reply });
          } catch (error) {
            console.error(`Gemini error (${model}, lần ${attempt}):`, error?.message || error);
            await new Promise((r) => setTimeout(r, 1500));
          }
        }
      }
    }

    if (client) {
      const response = await client.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: healthInstructions,
        input: safeMessages,
        max_output_tokens: 900,
        store: false
      });
      return res.json({
        reply: response.output_text || "Conan chưa tìm được câu trả lời phù hợp. Bạn thử hỏi lại nhé."
      });
    }

    if (process.env.OLLAMA_ENABLED === "true") {
      try {
        const ollamaResponse = await fetch(`${ollamaUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: ollamaModel,
            messages: [
              { role: "system", content: healthInstructions },
              ...safeMessages
            ],
            stream: false,
            options: { num_predict: 900 }
          }),
          signal: AbortSignal.timeout(120000)
        });

        if (!ollamaResponse.ok) throw new Error(`Ollama HTTP ${ollamaResponse.status}`);
        const data = await ollamaResponse.json();
        if (data.message?.content) {
          return res.json({ reply: data.message.content });
        }
      } catch (error) {
        console.error("Ollama error:", error?.message || error);
      }
    }

    res.json({ reply: getDemoReply(latestQuestion) });
  } catch (error) {
    console.error("Chat API error:", error?.message || error);
    res.status(500).json({
      error: "Có lỗi khi kết nối với AI. Vui lòng thử lại sau."
    });
  }
});

app.listen(port, () => {
  console.log(`Conan Health đang chạy tại http://localhost:${port}`);
});
