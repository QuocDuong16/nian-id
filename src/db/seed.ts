import { eq } from "drizzle-orm";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  capabilities,
  capabilityTranslations,
  profileTranslations,
  profiles,
  projectCapabilities,
  projectPlanetMappings,
  projectSectionTranslations,
  projectSections,
  projects,
  projectTranslations,
  socialLinks,
  tracks,
  type BodyKey,
  type ProceduralTrackRecipe,
} from "@/db/schema";
import { db, postgresClient } from "@/server/db/client";
import { log } from "@/server/log";

const PROFILE_ID = "00000000-0000-4000-8000-000000000001";
const ABOUT_ID = "00000000-0000-4000-8000-000000000002";

const capabilitySeed = [
  ["product-strategy", "skill", "Product strategy", "Chiến lược sản phẩm"],
  ["ui-systems", "skill", "UI systems", "Hệ thống giao diện"],
  ["frontend", "technology", "Frontend", "Frontend"],
  ["self-hosted", "technology", "Self-hosted", "Self-hosted"],
  ["creative-code", "skill", "Creative code", "Lập trình sáng tạo"],
  ["prototyping", "skill", "Prototyping", "Tạo mẫu"],
] as const;

// Each project earns its own capability set; a shared list turned every
// dossier tag into the same "Chiến lược sản phẩm" row.
const projectCapabilitySlugs: Record<string, readonly string[]> = {
  "nian-home": ["product-strategy", "self-hosted", "frontend"],
  vong: ["prototyping", "frontend"],
  "nian-id": ["creative-code", "frontend"],
  "signal-room": ["product-strategy", "ui-systems"],
  "quiet-hours": ["creative-code", "prototyping"],
};

const projectSeed = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    slug: "nian-home",
    year: "2026",
    bodyKey: "sun" as BodyKey,
    vi: {
      title: "Nian Home",
      shortSummary: "Hệ quản lý tài chính và sinh hoạt gia đình tự lưu trữ",
      category: "Sản phẩm · Hệ thống tự vận hành",
      description:
        "Ứng dụng tự vận hành gom chi tiêu, việc nhà và ghi chú gia đình về một dòng dữ liệu thống nhất.",
      highlight:
        "Gom nhiều công cụ rời rạc về một mô hình sự kiện thống nhất, với quy tắc đồng bộ và sao lưu rõ ràng.",
      role: "Product / Full-stack",
      focus: "System design",
      statusLabel: "Đang phát triển",
      orbitLabel: "Sản phẩm chính",
    },
    en: {
      title: "Nian Home",
      shortSummary: "Self-hosted OS for personal finance and household logs",
      category: "Product · Self-hosted OS",
      description:
        "A self-hosted personal system that unifies expenses, household chores, and notes on a single event timeline.",
      highlight:
        "Consolidated fragmented tools into a single event-timeline model with explicit sync and backup rules.",
      role: "Product / Full-stack",
      focus: "System design",
      statusLabel: "Evolving",
      orbitLabel: "Core product",
    },
    context: {
      vi: "Nian Home bắt đầu từ một bất tiện quen thuộc: tiền bạc nằm trong một ứng dụng, việc nhà nằm trong một bảng tính, còn ghi chú gia đình nằm rải rác ở nơi thứ ba — không nơi nào liên kết với nhau. Thay vì viết thêm một công cụ nữa, mình gom tất cả về cùng một mô hình: những việc lặp lại mỗi ngày là gì, chúng liên hệ với nhau ra sao, và màn hình chính chỉ cần giữ lại những thông tin thực sự cần xem.\n\nPhần lớn thời gian thiết kế dành cho việc cắt bớt thay vì thêm vào. Mọi tính năng muốn đưa vào hệ thống đều phải trả lời một câu hỏi: nếu bỏ nó đi, ngày mai có thiếu thứ gì không? Nguyên tắc này giữ cho ứng dụng gọn nhẹ và đáng tin.",
      en: "Nian Home started from an ordinary annoyance: money lived in one app, household chores in a spreadsheet, and family notes in a third — with no link between them. Rather than adding another tool, I rebuilt the system around one question: which routines repeat each day, how do they connect, and what actually belongs on the main screen?\n\nMost of the design effort went into cutting rather than adding. Every proposed feature has to pass one test: if it disappeared tomorrow, would anything be missing? That rule keeps the product compact and dependable.",
    },
    sections: [
      {
        vi: {
          heading: "Một mô hình thay vì nhiều ứng dụng",
          bodyMarkdown:
            "Quyết định kiến trúc quan trọng nhất của Nian Home nằm ở mô hình dữ liệu: thay vì tách một app cho tiền và một app cho việc nhà, mọi thứ đều được ghi lại như các sự kiện trên cùng một dòng thời gian. Một khoản chi, một việc lặp lại hằng tuần, hay một ghi chú sửa chữa trong nhà đều là các loại sự kiện có ngữ cảnh riêng; mỗi màn hình chỉ là một góc nhìn lọc từ dòng thời gian đó.\n\nCách tổ chức này giúp giao diện luôn nhất quán: không cần màn hình giải thích quy trình rườm rà vì toàn bộ dữ liệu bên dưới dùng chung một cấu trúc.",
        },
        en: {
          heading: "One model, not many apps",
          bodyMarkdown:
            "Nian Home's defining choice lives in the data model rather than the UI: instead of separate apps for finance and chores, everything is stored as events on a single timeline. A purchase, a recurring task, or a household note is simply a typed event with context, and every screen is a filtered view over that timeline.\n\nBecause the underlying structure stays uniform, no screen needs to explain complicated cross-app workflows.",
        },
      },
      {
        vi: {
          heading: "Độ tin cậy là một tính năng",
          bodyMarkdown:
            "Vì Nian Home tự lưu trữ, độ tin cậy không phải phần phụ. Bản sao lưu chạy định kỳ và được kiểm thử khôi phục như một bước bắt buộc; xung đột đồng bộ giữa các thiết bị được xử lý theo quy tắc rõ ràng thay vì âm thầm ghi đè.\n\nSản phẩm đang được hoàn thiện từng phần. Bước tiếp theo là nhập liệu nhanh từ điện thoại — vì phần lớn chi tiêu và việc nhà phát sinh khi không ngồi trước máy tính — rồi đến cơ chế chia sẻ có chọn lọc với người cùng nhà.",
        },
        en: {
          heading: "Dependability as a core feature",
          bodyMarkdown:
            "Because Nian Home is self-hosted, reliability is built into the daily workflow rather than treated as an ops afterthought. Backups run on a schedule and are test-restored regularly; sync conflicts across devices follow explicit resolution rules instead of silent overwrites.\n\nThe system is evolving deliberately. Next up is quick mobile capture — since most expenses and chores happen away from a desk — followed by selective sharing with other household members.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    slug: "vong",
    year: "2026",
    bodyKey: "earth" as BodyKey,
    vi: {
      title: "Vọng",
      shortSummary: "Nền tảng lưu giữ giọng kể và ký ức địa phương",
      category: "Trải nghiệm mobile · Cộng đồng",
      description:
        "Ứng dụng di động lưu trữ câu chuyện cộng đồng qua giọng nói và văn bản, tối ưu cho thao tác đọc chậm và máy cấu hình thấp.",
      highlight:
        "Kết hợp luồng kiểm duyệt nội dung và tải dữ liệu nhẹ cho thiết bị nhỏ, giữ trải nghiệm nghe đọc liền mạch.",
      role: "Design / Frontend",
      focus: "Storytelling",
      statusLabel: "Đang thực hiện",
      orbitLabel: "Câu chuyện con người",
    },
    en: {
      title: "Vọng",
      shortSummary: "Community storytelling for local voices and memory",
      category: "Mobile experience · Community",
      description:
        "A mobile community space for local voice recordings and written memory, built to load lightly on small devices.",
      highlight:
        "Paired structured moderation and lightweight pagination with audio playback that lets spoken stories end naturally.",
      role: "Design / Frontend",
      focus: "Storytelling",
      statusLabel: "In progress",
      orbitLabel: "Human stories",
    },
    context: {
      vi: "Vọng bắt đầu từ câu hỏi: một ứng dụng kể chuyện cộng đồng sẽ trông thế nào nếu không đo người đọc bằng thời gian lướt hay lượt xem liên hoàn? Ý tưởng về một không gian đặt giọng nói địa phương và ký ức chung làm trung tâm ra đời trước mọi bản phác thảo giao diện.\n\nQuá trình thiết kế tập trung vào trải nghiệm nghe và đọc liền mạch: khoảng nghỉ giữa hai bài, tốc độ chuyển cảnh vừa phải, và cho phép bản ghi âm kết thúc tự nhiên trong im lặng thay vì ép chạy nhạc nền lặp lại.",
      en: "Vọng grew out of a simple constraint: what would a community storytelling app look like if it refused to optimize for endless scrolling? The focus on local voices and shared regional memory came before any interface sketch.\n\nDesign work centered on listening and reading comfort: generous spacing between stories, unhurried transitions, and voice playback that lets a recording end naturally in silence rather than cutting to looping background audio.",
    },
    sections: [
      {
        vi: {
          heading: "Trải nghiệm đọc trước, giao diện sau",
          bodyMarkdown:
            "Vọng không khởi đầu từ wireframe mà từ kịch bản sử dụng thực tế: một câu chuyện dài bao lâu khi đọc thành tiếng, khoảng chuyển giữa hai bài cần bao nhiêu độ trễ, và bản ghi giọng nói của người kể có thể kết thúc tự nhiên hay không. Những quyết định này định hình toàn bộ giao diện phía sau.\n\nKiểu chữ được chọn để đọc dài dễ chịu; hiệu ứng chuyển cảnh giữ ở mức tối giản; mọi chi tiết trang trí không phục vụ việc nghe đọc đều bị loại bỏ.",
        },
        en: {
          heading: "Reading experience before interface",
          bodyMarkdown:
            "Vọng started from listening sessions rather than wireframes: how long a story runs aloud, how much breathing room sits between entries, and how spoken audio finishes. Those answers shaped every layout choice that followed.\n\nTypography favors sustained reading over quick scanning, transitions stay restrained, and any decorative motion that distracts from the story is removed.",
        },
      },
      {
        vi: {
          heading: "Cấu trúc chặt cho nội dung cộng đồng",
          bodyMarkdown:
            "Để phần nội dung tự do phát triển, nền tảng kỹ thuật bên dưới phải chặt chẽ. Mỗi câu chuyện được gắn với địa phương và thời điểm cụ thể; luồng xuất bản đi qua bước kiểm duyệt nhẹ trước khi hiển thị; và danh sách dài được phân trang gọn để không làm nóng hoặc chậm các máy cấu hình thấp.\n\nDự án đang được thử nghiệm với nhóm cộng đồng đầu tiên. Bước tiếp theo là quan sát người dùng thật nghe và kể lại câu chuyện vừa đọc để rà soát những chỗ ngắt quãng chưa hợp lý.",
        },
        en: {
          heading: "Structure beneath community stories",
          bodyMarkdown:
            "The emotional weight of community archives depends on predictable engineering underneath. Each entry is indexed by place and date, passes a light moderation queue before publishing, and loads in small batches so older phones stay responsive on long feeds.\n\nVọng is currently in testing with an initial local group. The next step is observing real participants read, listen, and retell stories to catch any remaining friction in the flow.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    slug: "nian-id",
    year: "2026",
    bodyKey: "mars" as BodyKey,
    vi: {
      title: "Nian ID",
      shortSummary: "Portfolio song ngữ vận hành như một ấn phẩm in",
      category: "Danh tính số · Lập trình sáng tạo",
      description:
        "Trang hồ sơ cá nhân tích hợp CMS tự lưu trữ, dữ liệu song ngữ Việt – Anh, trình phát Web Audio tổng hợp và bố cục mục lục báo in.",
      highlight:
        "Loại bỏ hoàn toàn WebGL để trang mở tức thì trên thiết bị di động, dùng CSS thuần cho xem trước và Web Audio cho âm thanh nền.",
      role: "Creative developer",
      focus: "Interaction",
      statusLabel: "Live concept",
      orbitLabel: "Bản in III",
    },
    en: {
      title: "Nian ID",
      shortSummary: "Bilingual portfolio structured like a print index",
      category: "Digital identity · Creative code",
      description:
        "A bilingual portfolio backed by a self-hosted CMS, live Web Audio synthesis, and a print-inspired index layout.",
      highlight:
        "Replaced 3D WebGL scenes with pure-CSS plate previews and live Web Audio synthesis for instant loading on any device.",
      role: "Creative developer",
      focus: "Interaction",
      statusLabel: "Live concept",
      orbitLabel: "Plate III",
    },
    context: {
      vi: "Trang web này giải quyết một thiếu sót phổ biến ở các portfolio: trang chỉ có một dải cuộn dài để xem ảnh, còn lập luận thiết kế và cách làm việc thì gần như vắng mặt. Nian ID sắp xếp hồ sơ cá nhân thành một mục lục rõ ràng, dẫn thẳng vào từng bài tiểu luận.\n\nÂm thanh nền được tổng hợp trực tiếp trong trình duyệt bằng Web Audio API, tiếng Việt và tiếng Anh tồn tại ngang hàng ngay từ lớp dữ liệu PostgreSQL, và không có chi tiết nào được đưa vào chỉ để trình diễn.",
      en: "This site addresses a common flaw in portfolios: long scrolling galleries show screenshots while hiding how the work was actually reasoned through. Nian ID treats the portfolio as an editorial index where each row opens directly into a structured case study.\n\nAmbient audio is synthesized live in the browser via Web Audio, Vietnamese and English are first-class equals in the PostgreSQL schema, and nothing is included purely for visual spectacle.",
    },
    sections: [
      {
        vi: {
          heading: "Tốc độ và sự rõ ràng trên hết",
          bodyMarkdown:
            "Sau nhiều thử nghiệm, quyết định dứt khoát nhất là loại bỏ toàn bộ cảnh dựng hình 3D WebGL. Không còn gánh nặng GPU, trang mở tức thì trên cả điện thoại cấu hình thấp, không gây nóng máy và đưa người xem thẳng đến nội dung.\n\nNền giấy ấm `#f1ece3`, mực chữ `#17140f`, đường kẻ 1px và cặp chữ Newsreader + Be Vietnam Pro tạo nên bản sắc ấn phẩm in mà không tranh chấp với chữ viết.",
        },
        en: {
          heading: "Speed and legibility first",
          bodyMarkdown:
            "After several iterations, the clearest architectural cut was removing the 3D WebGL scene entirely. Without GPU overhead, pages open immediately even on low-end phones, bringing visitors straight to typography, plates, and design reasoning.\n\nWarm bone paper `#f1ece3`, deep ink `#17140f`, 1px hairline rules, and Newsreader paired with Be Vietnam Pro carry the print identity without competing with the prose.",
        },
      },
      {
        vi: {
          heading: "Mỗi chi tiết là một bằng chứng",
          bodyMarkdown:
            "Nian ID tự đặt tiêu chuẩn hẹp: mọi thành phần đều có lý do kỹ thuật rõ ràng. Bảng mục lục xem trước ảnh bản in bằng CSS `:has()` không cần JavaScript nặng; trình phát âm thanh tổng hợp trực tiếp từ các bộ dao động sine và triangle; và mọi hộp thoại đều khóa focus cùng phím Escape đầy đủ.\n\nNếu một portfolio nói về sự cẩn trọng trong nghề, chính mã nguồn và trải nghiệm của nó phải chứng minh điều đó đầu tiên.",
        },
        en: {
          heading: "Every detail is evidence",
          bodyMarkdown:
            "Nian ID holds itself to a strict standard: every component earns its keep. The index ledger swaps plate previews via pure CSS `:has()`, ambient tracks synthesize live from sine and triangle oscillators, and every modal or drawer enforces focus trapping and Escape handling.\n\nIf a portfolio claims to care about craft and respect the reader's time, the site itself must be the first piece of evidence.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    slug: "signal-room",
    year: "2025",
    bodyKey: "jupiter" as BodyKey,
    vi: {
      title: "Signal Room",
      shortSummary: "Bảng điều hành tách lớp cảnh báo khỏi dữ liệu nền",
      category: "Sản phẩm dữ liệu · Vận hành",
      description:
        "Concept bảng điều hành giúp nhóm nhỏ phát hiện sự cố cần xử lý trong ngày mà không bị nhiễu bởi hàng loạt biểu đồ nền.",
      highlight:
        "Tổ chức lại thứ bậc thông tin theo câu hỏi vận hành: việc gì cần xử lý hôm nay, thay vì bày toàn bộ chỉ số hệ thống.",
      role: "Product designer",
      focus: "Clarity",
      statusLabel: "Case study",
      orbitLabel: "Lớp quyết định",
    },
    en: {
      title: "Signal Room",
      shortSummary: "Operational dashboard focused on daily decisions",
      category: "Data product · Operations",
      description:
        "A dashboard concept for small operations teams that surfaces today's actionable signals while keeping background telemetry one layer down.",
      highlight:
        "Organized hierarchy around one operational question—what needs action today—instead of displaying every available metric.",
      role: "Product designer",
      focus: "Clarity",
      statusLabel: "Case study",
      orbitLabel: "Decision layer",
    },
    context: {
      vi: "Signal Room xuất phát từ tình huống quen thuộc ở các đội ngũ ít người: quá nhiều màn hình giám sát nhưng thiếu tín hiệu rõ ràng để ra quyết định. Concept này đặt ra một giới hạn cứng ngay từ đầu — màn hình chính chỉ trả lời duy nhất một câu hỏi: hôm nay có việc gì cần xử lý không?\n\nMọi biểu đồ hay cảnh báo muốn xuất hiện đều phải phục vụ câu hỏi đó. Toàn bộ số liệu chi tiết vẫn tồn tại ở tầng sâu hơn để tra cứu khi cần, thay vì chen vào tầm mắt người vận hành.",
      en: "Signal Room started from a familiar problem in small teams: too few engineers watching too many dashboards, buried under noise instead of clear signals. The concept sets one strict constraint from the outset — the main screen answers a single question: does anything need attention today?\n\nEvery chart, status line, or alert has to serve that question. Underlying telemetry remains one click deeper whenever needed, never blocking the operator's first read.",
    },
    sections: [
      {
        vi: {
          heading: "Lớp quyết định",
          bodyMarkdown:
            "Signal Room được chia rõ thành hai tầng: lớp quyết định và lớp dữ liệu. Màn hình chính chỉ giữ những tín hiệu có thể làm thay đổi hành động trong ngày; phần chỉ số tham khảo nằm ngay bên dưới một bước bấm, luôn sẵn sàng khi kiểm tra nhưng không tự bật cảnh báo.\n\nMỗi cảnh báo muốn lên màn hình chính phải trả lời được: “nếu bỏ qua mục này, điều gì sẽ hỏng?”. Không trả lời được thì nó chỉ ở dạng dòng trạng thái. Ranh giới này giúp loại bỏ phần lớn các biểu đồ trang trí ngay từ bản phác thảo đầu tiên.",
        },
        en: {
          heading: "The decision layer",
          bodyMarkdown:
            "Signal Room is split along one boundary: the decision layer and the data layer. The home view holds only signals that change today's actions; supporting metrics live one level down, searchable on demand without competing for attention.\n\nBefore any alert earns space on the main screen, it must pass one check: “if ignored, what breaks?”. Anything that fails stays a plain status line. That rule eliminated most decorative charts before the first wireframe.",
        },
      },
      {
        vi: {
          heading: "Trung thực về phạm vi thử nghiệm",
          bodyMarkdown:
            "Signal Room là một case study thiết kế, không phải sản phẩm đã đưa vào vận hành, và hồ sơ này nêu rõ ranh giới đó. Đầu ra gồm bộ phác thảo giấy, bản prototype tương tác và kịch bản kiểm thử “sáng thứ Hai” để kiểm chứng xem màn hình chính có thực sự trả lời đúng một câu hỏi hay không.\n\nBài học lớn nhất nằm ở sự đánh đổi: để màn hình chính đủ sáng rõ, phần lớn dữ liệu phải chấp nhận lùi về phía sau — một lựa chọn phù hợp cho những nhóm nhỏ không có người trực màn hình 24/7.",
        },
        en: {
          heading: "A concept, honest about its limits",
          bodyMarkdown:
            "Signal Room is a design case study rather than a shipped production tool, and this dossier states that scope plainly. The artifacts consist of paper sketches, a clickable prototype, and a “Monday morning” walkthrough scenario testing whether the primary screen genuinely answers a single question.\n\nThe core takeaway is a deliberate trade-off: keeping the main screen legible requires pushing most telemetry behind it — a trade well suited to lean teams without dedicated monitoring staff.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    slug: "quiet-hours",
    // `year` is a year slot in every surface that renders it (legend
    // "role · year", dossier facts); the ongoing-ness lives in statusLabel.
    year: "2025",
    bodyKey: "saturn" as BodyKey,
    vi: {
      title: "Quiet Hours",
      shortSummary: "Các thử nghiệm đồ họa tạo sinh và Web Audio ngoài giờ",
      category: "Thử nghiệm sáng tạo · Liên tục",
      description:
        "Tập hợp các bài thử nghiệm nhỏ về đồ họa tạo sinh, tổng hợp âm thanh Web Audio và tương tác web viết ngoài giờ làm việc.",
      highlight:
        "Duy trì không gian thử nghiệm chất liệu mới, chỉ đưa vào sản phẩm thật khi giải quyết được bài toán cụ thể.",
      role: "Designer / Maker",
      focus: "Curiosity",
      statusLabel: "Đang tiếp diễn",
      orbitLabel: "Sau giờ làm",
    },
    en: {
      title: "Quiet Hours",
      shortSummary: "After-hours studies in generative graphics and sound",
      category: "Creative lab · Ongoing",
      description:
        "Ongoing after-hours studies in generative graphics, Web Audio synthesis, and tactile browser interactions.",
      highlight:
        "Maintains a compact sandbox for testing new browser materials, promoting ideas to production only when they solve a real problem.",
      role: "Designer / Maker",
      focus: "Curiosity",
      statusLabel: "Ongoing",
      orbitLabel: "After hours",
    },
    context: {
      vi: "Quiet Hours là nơi mình thử nghiệm các chất liệu kỹ thuật sau giờ làm, không chịu ràng buộc tiến độ dự án. Các bài thử đều nhỏ và tập trung: một phác thảo đồ họa tạo sinh chạy thử qua đêm, một hợp âm tổng hợp từ vài sóng sine, hoặc một tương tác kéo-thả có độ cản riêng.\n\nKhông thử nghiệm nào bắt buộc phải thành sản phẩm. Tuy vậy, một số phát hiện về độ mượt chuyển động, cách xử lý khoảng lặng trong âm thanh và chất liệu nền giấy đã được mang trở lại vào các dự án chính thức.",
      en: "Quiet Hours is where I test new browser materials after working hours, free from project deadlines. Each study stays small and focused: an overnight generative graphic, an ambient chord built from stacked sine waves, or a drag interaction tuned for physical resistance.\n\nNone of these studies are required to become products. Even so, several findings around motion timing, Web Audio filtering, and paper-grain surfaces eventually carried over into shipped work.",
    },
    sections: [
      {
        vi: {
          heading: "Chất liệu của những giờ thử nghiệm",
          bodyMarkdown:
            "Mỗi bài tập trong Quiet Hours xuất phát từ một chất liệu cụ thể thay vì một yêu cầu tính năng. Đồ họa tạo sinh giúp kiểm soát thời gian chuyển sắc độ; vài tần số sine chồng lớp dạy về độ dày và độ lọc tần cao trong âm thanh; còn thao tác kéo-thả được tinh chỉnh để tìm ngưỡng lực cản tự nhiên.\n\nMỗi thử nghiệm chỉ được ghi chép bằng một đoạn mô tả ngắn và một bản ghi màn hình — đủ để lưu lại bài học kỹ thuật mà không biến thành gánh nặng bảo trì.",
        },
        en: {
          heading: "Materials for after-hours study",
          bodyMarkdown:
            "Every Quiet Hours study begins with a single technical material rather than a feature brief. Procedural graphics test color timing; stacked sine oscillators explore lowpass resonance; and pointer-drag handlers are tuned to find natural resistance curves.\n\nEach study is documented with one short paragraph and one capture — enough to record the technical takeaway without turning side experiments into maintenance overhead.",
        },
      },
      {
        vi: {
          heading: "Quy tắc đưa vào sản phẩm thật",
          bodyMarkdown:
            "Quy tắc chuyển giao của Quiet Hours rất hẹp: một thử nghiệm chỉ bước vào sản phẩm chính khi nó giải quyết được một vấn đề cụ thể cho người dùng, chứ không vì trông bắt mắt. Tiêu chí này ngăn khu thử nghiệm biến thành nơi trưng bày hiệu ứng thừa.\n\nCác ghi chép vẫn đang được bổ sung đều đặn qua từng tuần với những hướng nhỏ về chuyển động, tổng hợp âm thanh trên trình duyệt và bố cục tài liệu đọc dài.",
        },
        en: {
          heading: "What graduates to production",
          bodyMarkdown:
            "Quiet Hours follows a strict graduation rule: an experiment enters a production project only when it solves a concrete usability or performance problem, never merely because it looks clever. That filter keeps the archive from turning into an effect showreel.\n\nNew entries continue to arrive between client work, exploring browser audio synthesis, restrained motion, and long-form reading ergonomics.",
        },
      },
    ],
  },
] as const;

const recipe = (frequencies: number[], hue: number): ProceduralTrackRecipe => ({
  frequencies,
  oscillatorTypes: ["sine", "sine", "triangle"],
  detuneCents: [0, -7, 5],
  lowpassHz: 720 + hue,
  lfoHz: 0.075,
  lfoDepth: 180,
});

await db.transaction(async (tx) => {
  await tx
    .insert(profiles)
    .values({
      id: PROFILE_ID,
      email: "hello@nian.id",
      location: "Vietnam",
      timezone: "UTC+7",
      acceptingWork: true,
    })
    .onConflictDoUpdate({
      target: profiles.id,
      set: {
        email: "hello@nian.id",
        location: "Vietnam",
        timezone: "UTC+7",
        acceptingWork: true,
        updatedAt: new Date(),
      },
    });

  for (const translation of [
    {
      profileId: PROFILE_ID,
      locale: "vi" as const,
      displayName: "Nian Nguyen",
      professionalTitle: "Creative technologist",
      availabilityLabel: "Đang nhận hợp tác sản phẩm & thiết kế",
      heroEyebrow: "№ 04 · BẢN GIẤY 2026",
      heroTitle: "Ý tưởng, hệ thống & những chi tiết nhỏ",
      heroAccent: "trên trang giấy mộc.",
      heroIntro:
        "Mình thiết kế giao diện và lập trình sản phẩm web, hệ thống thiết kế cùng công cụ tự vận hành — song ngữ Việt và Anh.",
      seoTitle: "Nian — Hồ sơ biên tập & Mục lục dự án",
      seoDescription:
        "Portfolio của Nian Nguyen — hồ sơ sản phẩm số, hệ thống thiết kế và lập trình sáng tạo bằng song ngữ Việt – Anh.",
    },
    {
      profileId: PROFILE_ID,
      locale: "en" as const,
      displayName: "Nian Nguyen",
      professionalTitle: "Creative technologist",
      availabilityLabel: "Open to product & engineering work",
      heroEyebrow: "№ 04 · PAPER EDITION 2026",
      heroTitle: "Ideas, systems & tiny details",
      heroAccent: "set on bone paper.",
      heroIntro:
        "I design interfaces and build full-stack web products, design systems, and self-hosted tools in Vietnamese and English.",
      seoTitle: "Nian — Editorial Dossier & Paper Index",
      seoDescription:
        "Portfolio of Nian Nguyen — case studies on digital products, design systems, and creative coding.",
    },
  ]) {
    await tx
      .insert(profileTranslations)
      .values(translation)
      .onConflictDoUpdate({
        target: [profileTranslations.profileId, profileTranslations.locale],
        set: {
          displayName: translation.displayName,
          professionalTitle: translation.professionalTitle,
          availabilityLabel: translation.availabilityLabel,
          heroEyebrow: translation.heroEyebrow,
          heroTitle: translation.heroTitle,
          heroAccent: translation.heroAccent,
          heroIntro: translation.heroIntro,
          seoTitle: translation.seoTitle,
          seoDescription: translation.seoDescription,
        },
      });
  }

  await tx
    .insert(aboutPages)
    .values({ id: ABOUT_ID, profileId: PROFILE_ID })
    .onConflictDoUpdate({
      target: aboutPages.id,
      set: { profileId: PROFILE_ID, updatedAt: new Date() },
    });

  for (const translation of [
    {
      aboutPageId: ABOUT_ID,
      locale: "vi" as const,
      eyebrow: "Sản phẩm, giao diện & kỹ thuật web",
      heading: "Về Nian",
      lead: "Mình thiết kế và lập trình trọn vẹn từ cấu trúc dữ liệu đến giao diện hoàn thiện.",
      bodyMarkdown:
        "Công việc của mình trải dài từ **kiến trúc sản phẩm**, **hệ thống giao diện** đến **lập trình web trọn gói**. Mình ưu tiên hạ tầng gọn nhẹ, tự chủ dữ liệu và hiệu năng thực tế trên mọi màn hình.",
      quote:
        "Giao diện tốt không cần phô diễn kỹ thuật; nó giúp người dùng đọc và làm việc ngay lập tức.",
    },
    {
      aboutPageId: ABOUT_ID,
      locale: "en" as const,
      eyebrow: "Product, design & web engineering",
      heading: "About Nian",
      lead: "I take products from data model and interface architecture through to production code.",
      bodyMarkdown:
        "My work spans **product architecture**, **UI systems**, and **full-stack web engineering**. I prefer lean, self-hosted setups where data models, typography, and browser performance reinforce each other.",
      quote:
        "Good software respects the reader's time: fast to load, clear to read, and free of ornament.",
    },
  ]) {
    await tx
      .insert(aboutTranslations)
      .values(translation)
      .onConflictDoUpdate({
        target: [aboutTranslations.aboutPageId, aboutTranslations.locale],
        set: {
          eyebrow: translation.eyebrow,
          heading: translation.heading,
          lead: translation.lead,
          bodyMarkdown: translation.bodyMarkdown,
          quote: translation.quote,
        },
      });
  }

  for (const stat of [
    {
      id: "20000000-0000-4000-8000-000000000001",
      aboutPageId: ABOUT_ID,
      value: "05",
      labelVi: "Hồ sơ đã xuất bản",
      labelEn: "Published dossiers",
      sortOrder: 1,
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      aboutPageId: ABOUT_ID,
      value: "VI / EN",
      labelVi: "Phiên bản song ngữ",
      labelEn: "Bilingual editions",
      sortOrder: 2,
    },
  ]) {
    await tx
      .insert(aboutStats)
      .values(stat)
      .onConflictDoUpdate({
        target: aboutStats.id,
        set: {
          aboutPageId: stat.aboutPageId,
          value: stat.value,
          labelVi: stat.labelVi,
          labelEn: stat.labelEn,
          sortOrder: stat.sortOrder,
        },
      });
  }

  for (const [index, [slug, kind, nameEn, nameVi]] of capabilitySeed.entries()) {
    const id = `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    await tx
      .insert(capabilities)
      .values({ id, slug, kind, sortOrder: index, published: true })
      .onConflictDoUpdate({
        target: capabilities.id,
        set: {
          slug,
          kind,
          sortOrder: index,
          published: true,
          updatedAt: new Date(),
        },
      });
    for (const [locale, name] of [
      ["vi", nameVi],
      ["en", nameEn],
    ] as const) {
      await tx
        .insert(capabilityTranslations)
        .values({ capabilityId: id, locale, name })
        .onConflictDoUpdate({
          target: [capabilityTranslations.capabilityId, capabilityTranslations.locale],
          set: { name },
        });
    }
  }

  for (const [index, project] of projectSeed.entries()) {
    await tx
      .insert(projects)
      .values({
        id: project.id,
        slug: project.slug,
        status: "published",
        year: project.year,
        sortOrder: index + 1,
        featured: true,
        publishedAt: new Date("2026-01-01T00:00:00.000Z"),
      })
      .onConflictDoUpdate({
        target: projects.id,
        set: {
          slug: project.slug,
          status: "published",
          year: project.year,
          sortOrder: index + 1,
          featured: true,
          updatedAt: new Date(),
        },
      });
    // This seed is the canonical demo content; re-running it refreshes the
    // seeded copy (operator edits made through the admin CMS are live data
    // and are not protected from a deliberate re-seed).
    for (const locale of ["vi", "en"] as const) {
      const translation = {
        ...project[locale],
        seoTitle: `${project[locale].title} — Nian`,
        seoDescription: project[locale].description,
      };
      await tx
        .insert(projectTranslations)
        .values({ projectId: project.id, locale, ...translation })
        .onConflictDoUpdate({
          target: [projectTranslations.projectId, projectTranslations.locale],
          set: translation,
        });
    }
    await tx
      .insert(projectPlanetMappings)
      .values({ projectId: project.id, bodyKey: project.bodyKey, sortOrder: index + 1 })
      .onConflictDoNothing();

    const sectionId = `40000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    await tx
      .insert(projectSections)
      .values({ id: sectionId, projectId: project.id, kind: "text", sortOrder: 1 })
      .onConflictDoNothing();
    // The context section carries its own narrative; the summary and the
    // highlight each appear exactly once elsewhere on the case study.
    for (const locale of ["vi", "en"] as const) {
      const heading = locale === "vi" ? "Bối cảnh" : "Context";
      const bodyMarkdown = project.context[locale];
      await tx
        .insert(projectSectionTranslations)
        .values({ sectionId, locale, heading, bodyMarkdown })
        .onConflictDoUpdate({
          target: [projectSectionTranslations.sectionId, projectSectionTranslations.locale],
          set: { heading, bodyMarkdown },
        });
    }

    // Follow-up sections: approach and status, enough for the on-page index
    // and a real reading arc (the draft note only shows below two sections).
    for (const [sectionOrder, section] of project.sections.entries()) {
      const extraId = `40000000-0000-4000-8000-${String(100 + index * 10 + sectionOrder).padStart(12, "0")}`;
      await tx
        .insert(projectSections)
        .values({ id: extraId, projectId: project.id, kind: "text", sortOrder: sectionOrder + 2 })
        .onConflictDoNothing();
      for (const locale of ["vi", "en"] as const) {
        await tx
          .insert(projectSectionTranslations)
          .values({
            sectionId: extraId,
            locale,
            heading: section[locale].heading,
            bodyMarkdown: section[locale].bodyMarkdown,
          })
          .onConflictDoUpdate({
            target: [projectSectionTranslations.sectionId, projectSectionTranslations.locale],
            set: { heading: section[locale].heading, bodyMarkdown: section[locale].bodyMarkdown },
          });
      }
    }
  }

  // Re-seed owns the demo capability links: clear each seeded project's rows
  // first so a removed slug never lingers, then insert its own set.
  const capabilityIdBySlug = new Map<string, string>(
    capabilitySeed.map(([slug], index) => [
      slug,
      `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    ]),
  );
  for (const project of projectSeed) {
    await tx.delete(projectCapabilities).where(eq(projectCapabilities.projectId, project.id));
    const capabilityIds = (projectCapabilitySlugs[project.slug] ?? [])
      .map((slug) => capabilityIdBySlug.get(slug))
      .filter((id): id is string => Boolean(id));
    if (capabilityIds.length > 0) {
      await tx
        .insert(projectCapabilities)
        .values(capabilityIds.map((capabilityId) => ({ projectId: project.id, capabilityId })));
    }
  }

  await tx
    .insert(socialLinks)
    .values([
      {
        id: "50000000-0000-4000-8000-000000000001",
        platform: "github",
        label: "GitHub",
        url: "https://github.com/niand",
        iconKey: "arrow",
        sortOrder: 1,
      },
      {
        id: "50000000-0000-4000-8000-000000000002",
        platform: "email",
        label: "Email",
        url: "mailto:hello@nian.id",
        iconKey: "arrow",
        sortOrder: 2,
      },
    ])
    .onConflictDoNothing();

  for (const track of [
    {
      id: "60000000-0000-4000-8000-000000000001",
      slug: "midnight-orbit",
      title: "Midnight Orbit",
      artist: "A2 · 110 / 165 / 220 Hz",
      sourceType: "procedural" as const,
      durationSeconds: 204,
      hue: 0,
      recipe: recipe([110, 164.81, 220], 0),
      sortOrder: 1,
      published: true,
    },
    {
      id: "60000000-0000-4000-8000-000000000002",
      slug: "blue-hour-signals",
      title: "Blue Hour Signals",
      artist: "G2 · 98 / 147 / 196 Hz",
      sourceType: "procedural" as const,
      durationSeconds: 238,
      hue: 42,
      recipe: recipe([98, 146.83, 196], 42),
      sortOrder: 2,
      published: true,
    },
    {
      id: "60000000-0000-4000-8000-000000000003",
      slug: "rain-on-europa",
      title: "Rain on Europa",
      artist: "E2 · 82 / 123 / 165 Hz",
      sourceType: "procedural" as const,
      durationSeconds: 192,
      hue: 88,
      recipe: recipe([82.41, 123.47, 164.81], 88),
      sortOrder: 3,
      published: true,
    },
  ]) {
    await tx
      .insert(tracks)
      .values(track)
      .onConflictDoUpdate({
        target: tracks.id,
        set: {
          slug: track.slug,
          title: track.title,
          artist: track.artist,
          sourceType: track.sourceType,
          durationSeconds: track.durationSeconds,
          hue: track.hue,
          recipe: track.recipe,
          sortOrder: track.sortOrder,
          published: track.published,
          updatedAt: new Date(),
        },
      });
  }
});

await postgresClient.end();
log.info("seeded bilingual portfolio content");
