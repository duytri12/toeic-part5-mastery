/* Add vocabulary by appending an item to a lesson's words array.
   Add questions to a set's questions array; answer is the correct option index. */
window.TOEIC_DATA = {
  grammar: [
    {
      id: "A",
      title: "Danh từ, động từ & nhận diện từ loại",
      rows: [
        ["Đại từ bất định", "Everyone, anyone, someone, no one, everything, anything, something, nothing → chủ ngữ số ít, động từ số ít."],
        ["The number of / A number of", "The number of + N số nhiều + V số ít (số lượng). A number of + N số nhiều + V số nhiều (một số)."],
        ["Sở hữu cách & tính từ sở hữu", "my / our / your / his / her / its / their + N. Đại từ sở hữu mine / ours / yours / his / hers / theirs đứng độc lập."],
        ["Đuôi danh từ", "-tion, -sion, -ance, -ence, -ment, -ity, -er, -or thường là danh từ."],
        ["Đuôi tính từ & trạng từ", "-ous, -ive, -able, -al, -ic, -ful, -less thường là tính từ. Tính từ + -ly thường là trạng từ."],
        ["Either…or / Neither…nor", "Động từ hòa hợp với chủ ngữ đứng gần nó nhất."],
        ["Vị trí trạng từ", "Trạng từ có thể bổ nghĩa cho động từ, tính từ hoặc trạng từ khác; highly qualified = rất có chuyên môn."]
      ]
    },
    {
      id: "B",
      title: "Điều kiện, so sánh & câu bị động",
      rows: [
        ["Điều kiện loại 1", "If + hiện tại đơn, S + will / can + V. Đảo ngữ: Should + S + V."],
        ["Điều kiện loại 2", "If + S + were / V2, S + would / could + V. Đảo ngữ: Were + S + …"],
        ["Điều kiện loại 3", "If + S + had + V3, S + would / could have + V3. Đảo ngữ: Had + S + V3."],
        ["So sánh bằng / hơn / nhất", "as + adj/adv + as; adj ngắn + -er / more + adj dài + than; the + -est / most + adj."],
        ["Câu bị động", "be + V3/ed; tiếp diễn: be being + V3/ed; hoàn thành: have/has been + V3/ed; modal: modal + be + V3/ed."],
        ["By the time", "By + mốc thời gian tương lai thường đi với tương lai hoàn thành: will have + V3."]
      ]
    },
    {
      id: "C",
      title: "Đại từ quan hệ & mệnh đề rút gọn",
      rows: [
        ["Who / Whom / Which / That", "Who làm chủ ngữ chỉ người; whom làm tân ngữ chỉ người; which chỉ vật; that dùng trong mệnh đề xác định."],
        ["Giới hạn của That", "Không dùng that sau dấu phẩy hoặc ngay sau giới từ."],
        ["Whose + danh từ", "Whose chỉ sự sở hữu và luôn đứng trước một danh từ."],
        ["Rút gọn chủ động", "Mệnh đề quan hệ mang nghĩa chủ động có thể rút gọn bằng V-ing."],
        ["Rút gọn bị động", "Mệnh đề quan hệ mang nghĩa bị động có thể rút gọn bằng V3/ed."]
      ]
    },
    {
      id: "D",
      title: "Cụm giới từ & liên từ cố định",
      rows: [
        ["01–10 · Thời điểm & lịch", "01 at first = lúc đầu; 02 at once = ngay lập tức; 03 at present = hiện tại; 04 at least = ít nhất; 05 at the beginning of = vào đầu; 06 in advance = trước; 07 in the meantime = trong lúc đó; 08 on time = đúng giờ; 09 ahead of schedule = trước kế hoạch; 10 prior to + N/V-ing = trước."],
        ["11–20 · Cách thức & quan hệ", "11 by chance = tình cờ; 12 by means of = bằng phương tiện; 13 by the end of = trước cuối; 14 by oneself = một mình; 15 for sale = đang bán; 16 for a while = trong một lúc; 17 in response to = để đáp lại; 18 in addition to + N/V-ing = ngoài ra; 19 in accordance with = phù hợp với; 20 with regard to = liên quan đến."],
        ["21–30 · Nguyên nhân & nhượng bộ", "21 due to + N/V-ing = do; 22 because of + N/V-ing = bởi vì; 23 owing to + N/V-ing = do; 24 because + S + V = bởi vì; 25 since + S + V = bởi vì/kể từ khi; 26 as + S + V = bởi vì; 27 despite + N/V-ing = mặc dù; 28 in spite of + N/V-ing = mặc dù; 29 although + S + V = mặc dù; 30 even though + S + V = mặc dù."],
        ["31–40 · Cụm giới từ thường gặp", "31 under new management = dưới sự quản lý mới; 32 under pressure = chịu áp lực; 33 under repair = đang sửa chữa; 34 under consideration = đang được xem xét; 35 in the event of + N = trong trường hợp; 36 in case of + N = phòng khi; 37 in favor of = ủng hộ; 38 in terms of = xét về; 39 in comparison with = so với; 40 regardless of + N = bất kể."],
        ["41–50 · Động từ + giới từ", "41 abide by = tuân thủ; 42 comply with = tuân thủ; 43 agree to + điều khoản = đồng ý; 44 refer to = đề cập đến; 45 participate in = tham gia; 46 apply for = nộp đơn xin; 47 be eligible for = đủ điều kiện hưởng; 48 be responsible for = chịu trách nhiệm; 49 be commensurate with = tương xứng với; 50 be subject to = tùy thuộc vào/chịu sự."],
        ["51–60 · Tính từ & cụm cố định", "51 be familiar with = quen thuộc với; 52 be capable of + N/V-ing = có khả năng; 53 be interested in = quan tâm đến; 54 be satisfied with = hài lòng với; 55 be aware of = nhận thức được; 56 be concerned about = lo ngại về; 57 be confident in = tin tưởng vào; 58 prevent A from + V-ing = ngăn A làm gì; 59 provide A with B = cung cấp B cho A; 60 take into account = cân nhắc."]
      ]
    }
  ],
  lessons: [
    { id: "contracts", title: "Contracts", words: [
      ["abide by", "v", "/əˈbaɪd baɪ/", "ờ-BAI-Đ bai", "tuân thủ", "abide by the agreement"],
      ["commitment", "n", "/kəˈmɪtmənt/", "cờ-MÍT-mừnt", "sự cam kết", "commitment to quality"],
      ["negotiate", "v", "/nɪˈɡoʊʃieɪt/", "nì-GÂU-shi-ây-t", "đàm phán", "negotiate a contract"]
    ]},
    { id: "marketing", title: "Marketing", words: [
      ["campaign", "n", "/kæmˈpeɪn/", "căm-PÂYN", "chiến dịch", "advertising campaign"],
      ["promote", "v", "/prəˈmoʊt/", "prờ-MÔUT", "quảng bá", "promote a new product"],
      ["consumer", "n", "/kənˈsuːmər/", "cần-SU-mờ", "người tiêu dùng", "consumer demand"]
    ]},
    { id: "warranty", title: "Warranty", words: [
      ["warranty", "n", "/ˈwɔːrənti/", "WO-rần-ti", "bảo hành", "under warranty"],
      ["defective", "adj", "/dɪˈfektɪv/", "đì-PHÉC-tiv", "bị lỗi", "defective equipment"],
      ["replacement", "n", "/rɪˈpleɪsmənt/", "rì-PLÂYS-mừnt", "sự thay thế", "request a replacement"]
    ]},
    { id: "planning", title: "Business Planning", words: [
      ["forecast", "n/v", "/ˈfɔːrkæst/", "PHO-cát", "dự báo", "sales forecast"],
      ["allocate", "v", "/ˈæləkeɪt/", "A-lờ-kây-t", "phân bổ", "allocate a budget"],
      ["objective", "n", "/əbˈdʒektɪv/", "ợb-GIÉC-tiv", "mục tiêu", "meet an objective"]
    ]},
    { id: "conference", title: "Conference", words: [
      ["attendee", "n", "/əˌtenˈdiː/", "ợ-ten-ĐI", "người tham dự", "conference attendees"],
      ["venue", "n", "/ˈvenjuː/", "VEN-niu", "địa điểm", "choose a venue"],
      ["agenda", "n", "/əˈdʒendə/", "ờ-GEN-đờ", "chương trình họp", "review the agenda"]
    ]},
    { id: "computer", title: "Computer", words: [
      ["software", "n", "/ˈsɔːftwer/", "SOFT-que", "phần mềm", "install software"],
      ["retrieve", "v", "/rɪˈtriːv/", "rì-TRIIV", "truy xuất", "retrieve a document"],
      ["compatible", "adj", "/kəmˈpætəbəl/", "cầm-PÁ-tờ-bồ", "tương thích", "compatible with the system"]
    ]},
    { id: "office-tech", title: "Office Technology", words: [
      ["device", "n", "/dɪˈvaɪs/", "đì-VAI-s", "thiết bị", "electronic device"],
      ["maintenance", "n", "/ˈmeɪntənəns/", "MÂYN-tờ-nần-s", "bảo trì", "routine maintenance"],
      ["efficient", "adj", "/ɪˈfɪʃənt/", "ì-PHI-shần-t", "hiệu quả", "energy-efficient equipment"]
    ]},
    { id: "procedures", title: "Office Procedures", words: [
      ["submit", "v", "/səbˈmɪt/", "sợp-MÍT", "nộp", "submit an expense report"],
      ["procedure", "n", "/prəˈsiːdʒər/", "prờ-SI-giờ", "thủ tục", "follow the procedure"],
      ["authorize", "v", "/ˈɔːθəraɪz/", "O-thờ-rai-z", "ủy quyền, cho phép", "authorize a payment"]
    ]},
    { id: "electronics", title: "Electronics", words: [
      ["appliance", "n", "/əˈplaɪəns/", "ờ-PLAI-ờn-s", "thiết bị điện", "household appliance"],
      ["portable", "adj", "/ˈpɔːrtəbəl/", "POR-tờ-bồ", "có thể mang theo", "portable speaker"],
      ["battery", "n", "/ˈbætəri/", "BA-tờ-ri", "pin", "rechargeable battery"]
    ]},
    { id: "correspondence", title: "Correspondence", words: [
      ["inquire", "v", "/ɪnˈkwaɪər/", "in-KHOAI-ờ", "hỏi thăm, yêu cầu thông tin", "inquire about an order"],
      ["enclosed", "adj", "/ɪnˈkloʊzd/", "in-KLÔUZ-đ", "được đính kèm", "enclosed document"],
      ["regarding", "prep", "/rɪˈɡɑːrdɪŋ/", "rì-GA-đing", "liên quan đến", "regarding your request"]
    ]},
    { id: "recruiting", title: "Recruiting", words: [
      ["applicant", "n", "/ˈæplɪkənt/", "A-plì-cần-t", "ứng viên", "qualified applicant"],
      ["vacancy", "n", "/ˈveɪkənsi/", "VÂY-cần-si", "vị trí trống", "job vacancy"],
      ["recruit", "v", "/rɪˈkruːt/", "rì-KRUUT", "tuyển dụng", "recruit new staff"]
    ]},
    { id: "interviewing", title: "Interviewing", words: [
      ["candidate", "n", "/ˈkændɪdət/", "CAN-đì-đət", "ứng viên", "interview a candidate"],
      ["qualification", "n", "/ˌkwɑːlɪfɪˈkeɪʃən/", "kwa-lì-phì-KÂY-shần", "trình độ chuyên môn", "professional qualifications"],
      ["relevant", "adj", "/ˈreləvənt/", "RE-lờ-vần-t", "liên quan", "relevant experience"]
    ]},
    { id: "hiring", title: "Hiring & Training", words: [
      ["orientation", "n", "/ˌɔːrienˈteɪʃən/", "o-ri-en-TÂY-shần", "buổi định hướng", "staff orientation"],
      ["supervisor", "n", "/ˈsuːpərvaɪzər/", "SU-pờ-vai-zờ", "người giám sát", "report to a supervisor"],
      ["trainee", "n", "/ˌtreɪˈniː/", "trây-NI", "nhân viên tập sự", "training program for trainees"]
    ]},
    { id: "benefits", title: "Salaries & Benefits", words: [
      ["compensation", "n", "/ˌkɑːmpənˈseɪʃən/", "com-pần-SÂY-shần", "thù lao, đãi ngộ", "competitive compensation"],
      ["eligible", "adj", "/ˈelɪdʒəbəl/", "E-lì-giờ-bồ", "đủ điều kiện", "eligible for benefits"],
      ["deduction", "n", "/dɪˈdʌkʃən/", "đì-ĐẮC-shần", "khoản khấu trừ", "tax deduction"]
    ]},
    { id: "awards", title: "Promotions & Awards", words: [
      ["achievement", "n", "/əˈtʃiːvmənt/", "ờ-CHIIV-mừnt", "thành tựu", "recognize an achievement"],
      ["promotion", "n", "/prəˈmoʊʃən/", "prờ-MÔU-shần", "sự thăng chức", "earn a promotion"],
      ["award", "n/v", "/əˈwɔːrd/", "ờ-WO-đ", "giải thưởng; trao thưởng", "receive an award"]
    ]},
    { id: "mixed", title: "Mixed TOEIC Review", words: [
      ["promptly", "adv", "/ˈprɑːmptli/", "PROMPT-li", "ngay lập tức, đúng giờ", "respond promptly"],
      ["substantially", "adv", "/səbˈstænʃəli/", "sợp-STAN-shờ-li", "đáng kể", "increase substantially"],
      ["commensurate", "adj", "/kəˈmensərət/", "cờ-MEN-sờ-rợt", "tương xứng", "commensurate with experience"]
    ]}
  ],
  sets: [
    {
      id: "pack-1", title: "Luyện tập 01", description: "Từ loại & cấu trúc câu", questions: [
        { id: "p1q1", topic: "word-form", prompt: "The regional manager spoke ------- about the new safety procedure.", options: ["clear", "clearly", "clarity", "clearing"], answer: 1, hint: "Chỗ trống bổ nghĩa cho động từ spoke.", translation: "Người quản lý khu vực đã nói rõ ràng về quy trình an toàn mới.", explanation: "Trạng từ clearly bổ nghĩa cho động từ spoke.", words: ["regional", "procedure"] },
        { id: "p1q2", topic: "word-form", prompt: "All employees must submit a ------- copy of the receipt.", options: ["read", "readily", "readable", "readability"], answer: 2, hint: "Trước danh từ copy cần một tính từ.", translation: "Tất cả nhân viên phải nộp một bản sao hóa đơn dễ đọc.", explanation: "Readable là tính từ bổ nghĩa cho danh từ copy.", words: ["submit", "receipt"] },
        { id: "p1q3", topic: "tense", prompt: "Ms. Park ------- the quarterly report before the meeting began.", options: ["finishes", "has finished", "had finished", "will finish"], answer: 2, hint: "Một hành động hoàn tất trước một mốc trong quá khứ.", translation: "Cô Park đã hoàn thành báo cáo quý trước khi cuộc họp bắt đầu.", explanation: "Quá khứ hoàn thành diễn tả hành động xảy ra trước began.", words: ["quarterly", "report"] },
        { id: "p1q4", topic: "preposition", prompt: "Please send the revised schedule ------- Friday afternoon.", options: ["by", "during", "among", "within"], answer: 0, hint: "Cần giới từ mang nghĩa hạn chót.", translation: "Vui lòng gửi lịch trình đã sửa trước hoặc vào chiều thứ Sáu.", explanation: "By Friday afternoon diễn tả hạn chót.", words: ["revised", "schedule"] }
      ]
    },
    {
      id: "pack-2", title: "Luyện tập 02", description: "Đại từ & liên từ", questions: [
        { id: "p2q1", topic: "pronoun", prompt: "The technician ------- repaired the copier will return this afternoon.", options: ["which", "who", "whose", "whom"], answer: 1, hint: "Đại từ quan hệ làm chủ ngữ và thay cho người.", translation: "Kỹ thuật viên đã sửa máy photocopy sẽ quay lại vào chiều nay.", explanation: "Who thay cho người và làm chủ ngữ của repaired.", words: ["technician", "copier"] },
        { id: "p2q2", topic: "conjunction", prompt: "The shipment was delayed ------- severe weather in the region.", options: ["although", "because", "because of", "despite"], answer: 2, hint: "Sau chỗ trống là cụm danh từ, không có chủ ngữ + động từ.", translation: "Lô hàng bị trì hoãn do thời tiết khắc nghiệt trong khu vực.", explanation: "Because of đi với cụm danh từ; because đi với mệnh đề.", words: ["shipment", "severe"] },
        { id: "p2q3", topic: "pronoun", prompt: "Each of the applicants ------- asked to provide two references.", options: ["were", "are", "was", "have"], answer: 2, hint: "Chủ ngữ chính each mang nghĩa số ít.", translation: "Mỗi ứng viên được yêu cầu cung cấp hai người tham khảo.", explanation: "Each of + danh từ số nhiều vẫn dùng động từ số ít; câu bị động quá khứ là was asked.", words: ["applicant", "reference"] },
        { id: "p2q4", topic: "conjunction", prompt: "------- the presentation was brief, it covered all the key findings.", options: ["Despite", "Although", "Because of", "During"], answer: 1, hint: "Sau chỗ trống là mệnh đề đầy đủ có chủ ngữ và động từ.", translation: "Mặc dù bài thuyết trình ngắn, nó đã bao quát mọi phát hiện chính.", explanation: "Although nối hai mệnh đề; despite phải theo sau bởi danh từ hoặc V-ing.", words: ["presentation", "finding"] }
      ]
    },
    {
      id: "pack-3", title: "Luyện tập 03", description: "Thì & câu bị động", questions: [
        { id: "p3q1", topic: "tense", prompt: "The new inventory system ------- at all three warehouses next month.", options: ["installs", "will install", "will be installed", "has installed"], answer: 2, hint: "Hệ thống nhận hành động; dấu hiệu thời gian là next month.", translation: "Hệ thống kiểm kê mới sẽ được lắp đặt tại cả ba nhà kho vào tháng tới.", explanation: "Chủ ngữ system là đối tượng được lắp đặt; dùng will be + V3.", words: ["inventory", "warehouse"] },
        { id: "p3q2", topic: "tense", prompt: "By the time the guests arrive, the caterer ------- the tables.", options: ["sets", "will have set", "was setting", "has set"], answer: 1, hint: "By the time + mệnh đề hiện tại chỉ mốc hoàn tất trong tương lai.", translation: "Trước khi khách đến, đơn vị cung cấp tiệc sẽ đã sắp bàn xong.", explanation: "Tương lai hoàn thành: will have + V3, hành động hoàn tất trước mốc arrive.", words: ["caterer", "guest"] },
        { id: "p3q3", topic: "word-form", prompt: "The board reached a ------- decision after reviewing the proposal.", options: ["unanimously", "unanimous", "unanimity", "unite"], answer: 1, hint: "Tính từ đứng trước danh từ decision.", translation: "Hội đồng đã đi đến một quyết định nhất trí sau khi xem xét đề xuất.", explanation: "Unanimous là tính từ bổ nghĩa cho decision.", words: ["unanimous", "proposal"] },
        { id: "p3q4", topic: "preposition", prompt: "The updated policy will take effect ------- July 1.", options: ["at", "on", "in", "by"], answer: 1, hint: "Dùng giới từ với ngày cụ thể.", translation: "Chính sách cập nhật sẽ có hiệu lực vào ngày 1 tháng 7.", explanation: "On đứng trước ngày cụ thể.", words: ["policy", "take effect"] }
      ]
    },
    {
      id: "pack-4", title: "Luyện tập 04", description: "Cụm từ & từ vựng", questions: [
        { id: "p4q1", topic: "vocabulary", prompt: "Employees are encouraged to submit travel expenses -------.", options: ["in advance", "in turn", "at random", "by chance"], answer: 0, hint: "Cần cụm từ mang nghĩa trước thời điểm cần xử lý.", translation: "Nhân viên được khuyến khích gửi chi phí đi lại trước.", explanation: "In advance có nghĩa là trước, sớm hơn thời điểm dự kiến.", words: ["expense", "encourage"] },
        { id: "p4q2", topic: "vocabulary", prompt: "The company is ------- for a reduced shipping rate under the new agreement.", options: ["eligible", "capable", "familiar", "responsible"], answer: 0, hint: "Cụm cố định: be ___ for a benefit.", translation: "Công ty đủ điều kiện được hưởng mức phí vận chuyển giảm theo thỏa thuận mới.", explanation: "Be eligible for = đủ điều kiện để nhận hoặc hưởng điều gì.", words: ["eligible", "agreement"] },
        { id: "p4q3", topic: "word-form", prompt: "The director thanked the staff for their ------- during the transition.", options: ["cooperate", "cooperative", "cooperation", "cooperatively"], answer: 2, hint: "Sau tính từ sở hữu their cần danh từ.", translation: "Giám đốc cảm ơn nhân viên vì sự hợp tác của họ trong giai đoạn chuyển đổi.", explanation: "Cooperation là danh từ sau tính từ sở hữu their.", words: ["transition", "cooperation"] },
        { id: "p4q4", topic: "preposition", prompt: "The repair costs are commensurate ------- the age of the equipment.", options: ["to", "for", "with", "by"], answer: 2, hint: "Nhớ cụm tính từ cố định commensurate ___.", translation: "Chi phí sửa chữa tương xứng với tuổi đời của thiết bị.", explanation: "Cụm cố định: commensurate with = tương xứng với.", words: ["commensurate", "equipment"] }
      ]
    },
    {
      id: "pack-5", title: "Luyện tập 05", description: "Điều kiện & so sánh", questions: [
        { id: "p5q1", topic: "tense", prompt: "If the supplier confirms today, we ------- the order tomorrow.", options: ["ship", "shipped", "will ship", "would ship"], answer: 2, hint: "Điều kiện có thể xảy ra ở hiện tại hoặc tương lai.", translation: "Nếu nhà cung cấp xác nhận hôm nay, chúng tôi sẽ gửi đơn hàng vào ngày mai.", explanation: "Điều kiện loại 1: If + hiện tại đơn, mệnh đề chính + will + V.", words: ["supplier", "confirm"] },
        { id: "p5q2", topic: "word-form", prompt: "This year's conference was ------- attended than last year's event.", options: ["more widely", "most wide", "widest", "wider"], answer: 0, hint: "Cần trạng từ bổ nghĩa cho attended; có than chỉ so sánh hơn.", translation: "Hội nghị năm nay được tham dự rộng rãi hơn sự kiện năm ngoái.", explanation: "More widely là dạng so sánh hơn của trạng từ widely.", words: ["conference", "attend"] },
        { id: "p5q3", topic: "conjunction", prompt: "------- the office is small, it has a well-equipped training room.", options: ["Despite", "Although", "Because of", "In spite of"], answer: 1, hint: "Sau chỗ trống là mệnh đề the office is small.", translation: "Mặc dù văn phòng nhỏ, nơi đây có một phòng đào tạo được trang bị tốt.", explanation: "Although theo sau bởi mệnh đề hoàn chỉnh.", words: ["well-equipped", "training"] },
        { id: "p5q4", topic: "preposition", prompt: "The new model is considerably less expensive ------- its predecessor.", options: ["as", "than", "from", "to"], answer: 1, hint: "Từ khóa so sánh hơn là less expensive.", translation: "Mẫu mới rẻ hơn đáng kể so với mẫu tiền nhiệm.", explanation: "So sánh hơn dùng than.", words: ["considerably", "predecessor"] }
      ]
    },
    {
      id: "pack-6", title: "Luyện tập 06", description: "Mệnh đề quan hệ & đại từ", questions: [
        { id: "p6q1", topic: "pronoun", prompt: "Please return the access card to the colleague to ------- it was issued.", options: ["who", "whose", "whom", "which"], answer: 2, hint: "Sau giới từ to cần đại từ quan hệ làm tân ngữ chỉ người.", translation: "Vui lòng trả thẻ ra vào cho đồng nghiệp đã được cấp thẻ.", explanation: "Whom là đại từ quan hệ làm tân ngữ chỉ người; có thể đứng sau giới từ.", words: ["colleague", "issue"] },
        { id: "p6q2", topic: "pronoun", prompt: "The museum, ------- opened its new wing in May, offers guided tours.", options: ["that", "which", "whose", "whom"], answer: 1, hint: "Mệnh đề có dấu phẩy bổ sung thông tin cho vật.", translation: "Bảo tàng, nơi đã mở khu mới vào tháng Năm, tổ chức các chuyến tham quan có hướng dẫn.", explanation: "Which dùng cho vật trong mệnh đề quan hệ không xác định; không dùng that sau dấu phẩy.", words: ["museum", "guided tour"] },
        { id: "p6q3", topic: "word-form", prompt: "The forms ------- by the finance department are available online.", options: ["prepare", "preparing", "prepared", "preparation"], answer: 2, hint: "Biểu mẫu được bộ phận tài chính chuẩn bị: nghĩa bị động.", translation: "Các biểu mẫu do phòng tài chính chuẩn bị có sẵn trên mạng.", explanation: "Rút gọn mệnh đề quan hệ bị động bằng V3: forms prepared by…", words: ["finance", "available"] },
        { id: "p6q4", topic: "pronoun", prompt: "Applicants ------- portfolios are selected will be contacted by e-mail.", options: ["who", "whom", "whose", "which"], answer: 2, hint: "Chỗ trống đứng trước danh từ portfolios để chỉ sở hữu.", translation: "Các ứng viên có hồ sơ năng lực được chọn sẽ được liên hệ qua email.", explanation: "Whose + danh từ diễn tả sự sở hữu.", words: ["applicant", "portfolio"] }
      ]
    },
    {
      id: "pack-7", title: "Luyện tập 07", description: "Giới từ & liên từ", questions: [
        { id: "p7q1", topic: "conjunction", prompt: "The store remained open ------- the power outage affected nearby buildings.", options: ["despite", "because", "although", "during"], answer: 2, hint: "Sau chỗ trống là mệnh đề có chủ ngữ và động từ.", translation: "Cửa hàng vẫn mở cửa mặc dù sự cố mất điện ảnh hưởng đến các tòa nhà lân cận.", explanation: "Although + mệnh đề; despite + cụm danh từ.", words: ["outage", "nearby"] },
        { id: "p7q2", topic: "preposition", prompt: "All visitors must sign in ------- entering the laboratory.", options: ["prior to", "because", "although", "whereas"], answer: 0, hint: "Sau chỗ trống là V-ing, dùng cụm giới từ chỉ trước khi.", translation: "Tất cả khách phải đăng ký trước khi vào phòng thí nghiệm.", explanation: "Prior to + danh từ hoặc V-ing = trước khi.", words: ["visitor", "laboratory"] },
        { id: "p7q3", topic: "conjunction", prompt: "------- several reminders, a few participants have not registered.", options: ["Although", "Despite", "Because", "Since"], answer: 1, hint: "Sau chỗ trống là cụm danh từ several reminders.", translation: "Mặc dù đã có vài lời nhắc, một số người tham gia vẫn chưa đăng ký.", explanation: "Despite + cụm danh từ; although + mệnh đề.", words: ["participant", "register"] },
        { id: "p7q4", topic: "preposition", prompt: "The hotel is currently operating ------- new management.", options: ["under", "across", "between", "toward"], answer: 0, hint: "Cụm cố định nghĩa là dưới sự quản lý mới.", translation: "Khách sạn hiện đang hoạt động dưới sự quản lý mới.", explanation: "Under new management là cụm cố định.", words: ["currently", "management"] }
      ]
    },
    {
      id: "pack-8", title: "Luyện tập 08", description: "Từ loại & collocation", questions: [
        { id: "p8q1", topic: "word-form", prompt: "The supplier responded ------- to the request for a price estimate.", options: ["prompt", "promptly", "promptness", "prompting"], answer: 1, hint: "Chỗ trống bổ nghĩa cho động từ responded.", translation: "Nhà cung cấp đã phản hồi nhanh chóng yêu cầu báo giá.", explanation: "Promptly là trạng từ bổ nghĩa cho responded.", words: ["supplier", "estimate"] },
        { id: "p8q2", topic: "vocabulary", prompt: "The manufacturer will ------- the damaged parts at no additional cost.", options: ["replace", "resemble", "reveal", "reserve"], answer: 0, hint: "Linh kiện hỏng sẽ được đổi mới, không mất thêm phí.", translation: "Nhà sản xuất sẽ thay thế các linh kiện hỏng mà không tính thêm phí.", explanation: "Replace = thay thế; collocation replace damaged parts.", words: ["manufacturer", "additional"] },
        { id: "p8q3", topic: "word-form", prompt: "A ------- review of the proposal will be completed by Tuesday.", options: ["comprehend", "comprehensive", "comprehensively", "comprehension"], answer: 1, hint: "Tính từ đứng trước danh từ review.", translation: "Việc xem xét toàn diện đề xuất sẽ được hoàn tất trước thứ Ba.", explanation: "Comprehensive là tính từ bổ nghĩa cho review.", words: ["comprehensive", "proposal"] },
        { id: "p8q4", topic: "vocabulary", prompt: "The museum's new exhibit has received ------- reviews from visitors.", options: ["favorable", "temporary", "ordinary", "previous"], answer: 0, hint: "Chọn tính từ mang nghĩa tích cực phù hợp với reviews.", translation: "Triển lãm mới của bảo tàng nhận được nhiều đánh giá tích cực từ khách tham quan.", explanation: "Favorable reviews = những đánh giá thuận lợi, tích cực.", words: ["exhibit", "favorable"] }
      ]
    },
    {
      id: "pack-9", title: "Luyện tập 09", description: "Ôn tổng hợp cấu trúc", questions: [
        { id: "p9q1", topic: "tense", prompt: "A number of local businesses ------- donations to the food bank.", options: ["has made", "makes", "have made", "was making"], answer: 2, hint: "A number of + danh từ số nhiều đi với động từ số nhiều.", translation: "Một số doanh nghiệp địa phương đã quyên góp cho ngân hàng thực phẩm.", explanation: "A number of + N số nhiều dùng động từ số nhiều; hiện tại hoàn thành là have made.", words: ["local", "donation"] },
        { id: "p9q2", topic: "word-form", prompt: "The new software makes it possible to track orders more -------.", options: ["accurate", "accuracy", "accurately", "accurateness"], answer: 2, hint: "Bổ nghĩa cho động từ track bằng trạng từ.", translation: "Phần mềm mới giúp theo dõi đơn hàng chính xác hơn.", explanation: "Accurately là trạng từ bổ nghĩa cho track.", words: ["track", "accurately"] },
        { id: "p9q3", topic: "preposition", prompt: "The workshop is designed for employees ------- supervisory experience.", options: ["with", "among", "during", "toward"], answer: 0, hint: "Cần giới từ mang nghĩa có / sở hữu kinh nghiệm.", translation: "Buổi hội thảo dành cho nhân viên có kinh nghiệm giám sát.", explanation: "Employees with experience = nhân viên có kinh nghiệm.", words: ["workshop", "supervisory"] },
        { id: "p9q4", topic: "conjunction", prompt: "The reservation can be changed ------- the customer calls before noon.", options: ["as long as", "in spite of", "due to", "regardless"], answer: 0, hint: "Mệnh đề nêu điều kiện để có thể đổi chỗ đặt.", translation: "Có thể thay đổi đặt chỗ miễn là khách hàng gọi trước buổi trưa.", explanation: "As long as + mệnh đề diễn tả điều kiện: miễn là.", words: ["reservation", "regardless"] }
      ]
    },
    {
      id: "pack-10", title: "Luyện tập 10", description: "Tổng kết Part 5", questions: [
        { id: "p10q1", topic: "tense", prompt: "The conference room ------- for a staff meeting when the director arrived.", options: ["is prepared", "was being prepared", "has prepared", "will prepare"], answer: 1, hint: "Việc chuẩn bị đang diễn ra và nhận tác động tại một thời điểm quá khứ.", translation: "Phòng hội nghị đang được chuẩn bị cho cuộc họp nhân viên khi giám đốc đến.", explanation: "Quá khứ tiếp diễn bị động: was being + V3.", words: ["conference", "director"] },
        { id: "p10q2", topic: "pronoun", prompt: "The proposal was approved by the committee, ------- surprised the project team.", options: ["that", "what", "which", "who"], answer: 2, hint: "Dấu phẩy nối mệnh đề quan hệ bổ sung ý cho cả mệnh đề trước.", translation: "Đề xuất đã được hội đồng phê duyệt, điều này khiến nhóm dự án ngạc nhiên.", explanation: "Which sau dấu phẩy có thể thay cho cả mệnh đề trước; không dùng that.", words: ["proposal", "committee"] },
        { id: "p10q3", topic: "conjunction", prompt: "The manager postponed the inspection ------- the equipment had not arrived.", options: ["because", "despite", "during", "in spite of"], answer: 0, hint: "Theo sau chỗ trống là mệnh đề nêu lý do.", translation: "Người quản lý hoãn việc kiểm tra vì thiết bị chưa đến.", explanation: "Because + mệnh đề đầy đủ để nêu nguyên nhân.", words: ["postpone", "inspection"] },
        { id: "p10q4", topic: "vocabulary", prompt: "The training schedule is ------- with the needs of newly hired staff.", options: ["consistent", "eligible", "aware", "capable"], answer: 0, hint: "Cụm tính từ + with mang nghĩa phù hợp, nhất quán.", translation: "Lịch đào tạo phù hợp với nhu cầu của nhân viên mới được tuyển.", explanation: "Consistent with = phù hợp / nhất quán với.", words: ["schedule", "newly hired"] }
      ]
    }
  ],
  topics: [
    ["word-form", "Từ loại"],
    ["tense", "Thì & hòa hợp"],
    ["pronoun", "Đại từ & mệnh đề quan hệ"],
    ["preposition", "Giới từ & cụm từ"],
    ["conjunction", "Liên từ"],
    ["vocabulary", "Từ vựng"]
  ]
};
