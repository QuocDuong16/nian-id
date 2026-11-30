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
      shortSummary: "Một hệ điều hành riêng tư cho đời sống thường ngày",
      category: "Sản phẩm chủ lực · Hệ sinh thái sản phẩm",
      description:
        "Một personal OS self-hosted gom tài chính, vận hành gia đình và những nhịp sống thường ngày vào một hệ thống riêng tư, nhất quán và dễ tin cậy.",
      highlight:
        "Biến nhiều công cụ rời rạc thành một mô hình sản phẩm chung, với ngôn ngữ giao diện bình tĩnh và các guardrail rõ ràng.",
      role: "Product / Full-stack",
      focus: "System design",
      statusLabel: "Đang phát triển",
      orbitLabel: "Sản phẩm lõi",
    },
    en: {
      title: "Nian Home",
      shortSummary: "A private operating system for everyday life",
      category: "Flagship product · Product ecosystem",
      description:
        "A self-hosted personal OS that brings finance, household operations, and everyday rhythms into one private and dependable system.",
      highlight:
        "Turned fragmented tools into a coherent product model with calm interface language and explicit guardrails.",
      role: "Product / Full-stack",
      focus: "System design",
      statusLabel: "Evolving",
      orbitLabel: "Core product",
    },
    context: {
      vi: "Nian Home bắt đầu từ một quan sát rất đời: tiền bạc nằm trong một ứng dụng, việc nhà nằm trong một bảng tính, những ghi chú quan trọng nằm rải rác ở nơi thứ ba — và không nơi nào nói chuyện được với nhau. Thay vì cộng thêm một công cụ nữa, mình thử vẽ lại cả hệ thống: những việc nào thật sự lặp lại mỗi ngày, chúng liên hệ với nhau thế nào, và đâu là phần giao diện cần được giữ bình tĩnh nhất.\n\nPhần lớn công sức dành cho việc rút bớt chứ không phải thêm vào. Mỗi tính năng muốn vào hệ thống đều phải trả lời một câu hỏi: nếu bỏ nó đi, ngày mai có thiếu thứ gì không? Nguyên tắc ấy giữ cho sản phẩm chậm lớn nhưng luôn đáng tin.",
      en: "Nian Home started from a very ordinary observation: money lived in one app, household chores in a spreadsheet, important notes scattered across a third — and none of them talked to each other. Instead of adding yet another tool, I tried to redraw the whole system: which routines actually repeat every day, how they relate to each other, and which part of the interface needs to stay the calmest.\n\nMost of the effort went into removing rather than adding. Every feature that wants into the system has to answer one question: if this disappeared tomorrow, would anything be missing? That principle keeps the product growing slowly, but dependable.",
    },
    sections: [
      {
        vi: {
          heading: "Một mô hình thay vì nhiều ứng dụng",
          bodyMarkdown:
            "Quyết định kiến trúc quan trọng nhất của Nian Home không nằm ở giao diện mà ở mô hình dữ liệu: thay vì một ứng dụng cho tiền, một ứng dụng cho việc nhà, mọi thứ đều ghi lại như những sự kiện trên cùng một dòng thời gian. Chi tiêu, công việc lặp, một ghi chú về nhà cửa: mỗi cái chỉ là một loại sự kiện có ngữ cảnh riêng, và mỗi màn hình chỉ là một cách nhìn lại dòng thời gian đó.\n\nCách làm này đổi luôn bản chất của câu hỏi thiết kế. Thay vì hỏi “tính năng này nên đứng ở đâu?”, mình hỏi “nó thay đổi dòng thời gian như thế nào?”. Giao diện vì thế giữ được sự bình tĩnh: không có màn hình nào phải giải thích một hệ thống phức tạp, vì hệ thống bên dưới vốn đã nhất quán.",
        },
        en: {
          heading: "One model, not many apps",
          bodyMarkdown:
            "Nian Home's most important architectural decision lives in the data model, not the interface: instead of one app for money and another for household chores, everything is recorded as events on a single timeline. A purchase, a recurring chore, a note about the house: each is just one kind of event with its own context, and every screen is simply another way of reading that timeline back.\n\nThis changes the nature of the design question. Instead of asking “where should this feature live?”, I ask “how does it change the timeline?”. The interface stays calm as a result: no screen has to explain a complicated system, because the system underneath is already coherent.",
        },
      },
      {
        vi: {
          heading: "Đáng tin cậy hơn nhanh gọn",
          bodyMarkdown:
            "Vì Nian Home self-hosted, độ tin cậy là một tính năng chứ không phải một chi tiết vận hành. Bản sao lưu chạy định kỳ và được khôi phục thử lại như một phần của quy trình; xung đột đồng bộ giữa các thiết bị được giải quyết theo quy tắc rõ ràng thay vì âm thầm ghi đè. Những việc không sang trọng này chiếm phần lớn thời gian kỹ thuật, và đó là chủ đích.\n\nSản phẩm đang trong giai đoạn phát triển chậm rãi. Bước tiếp theo là ghi nhanh nội dung từ điện thoại, vì phần lớn sự kiện trong đời xảy ra khi không ai ngồi trước máy tính, rồi đến phần chia sẻ có chọn lọc với người cùng nhà. Mỗi bước đều phải qua lại cùng một câu hỏi cũ: nếu bỏ nó đi, ngày mai có thiếu thứ gì không?",
        },
        en: {
          heading: "Dependable over fast",
          bodyMarkdown:
            "Because Nian Home is self-hosted, dependability is a feature rather than an operations footnote. Backups run on a schedule and get test-restored as part of the routine; sync conflicts between devices resolve by an explicit rule instead of a silent overwrite. This unglamorous work takes most of the engineering time, on purpose.\n\nThe product is in a deliberately slow growth phase. The next step is quick capture from a phone, because most of life's events happen away from a desk, followed by selective sharing with the rest of the household. Every step has to answer the same old question: if this disappeared tomorrow, would anything be missing?",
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
      shortSummary: "Những câu chuyện luôn ở gần nhà",
      category: "Trải nghiệm mobile · Cộng đồng",
      description:
        "Một không gian kể chuyện cộng đồng đặt cảm xúc, giọng nói và ký ức địa phương ở trung tâm — được thiết kế để việc khám phá nội dung luôn nhẹ nhàng.",
      highlight:
        "Xây dựng trải nghiệm khám phá giàu cảm xúc mà không đánh đổi cấu trúc nội dung, khả năng quản trị và hiệu năng trên thiết bị nhỏ.",
      role: "Design / Frontend",
      focus: "Storytelling",
      statusLabel: "Đang thực hiện",
      orbitLabel: "Câu chuyện con người",
    },
    en: {
      title: "Vọng",
      shortSummary: "Stories that feel close to home",
      category: "Mobile experience · Community",
      description:
        "A community storytelling space that centers emotion, voice, and local memory while keeping discovery gentle and approachable.",
      highlight:
        "Built an emotionally rich discovery experience without sacrificing content structure, moderation, or small-device performance.",
      role: "Design / Frontend",
      focus: "Storytelling",
      statusLabel: "In progress",
      orbitLabel: "Human stories",
    },
    context: {
      vi: "Vọng được nghĩ ra quanh một câu hỏi nhỏ: nếu một nền tảng kể chuyện không đo người đọc bằng số lần cuộn, thì nhịp của nó sẽ trông như thế nào? Ý tưởng về một không gian kể chuyện cộng đồng — nơi giọng địa phương và ký ức chung được đặt ở vị trí trung tâm — đến trước bất kỳ bản phác thảo giao diện nào.\n\nPhần thiết kế dành nhiều thời gian nhất cho những khoảnh khắc lặng: khoảng nghỉ giữa hai câu chuyện, tốc độ chuyển cảnh, cách một đoạn âm thanh được phép kết thúc thay vì bị cắt ngang. Cấu trúc nội dung phải đủ chắc để phần cảm xúc được phép tự do — đó là sự đánh đổi mà mình thấy đáng.",
      en: "Vọng grew out of a small question: if a storytelling platform refused to measure readers by scroll count, what rhythm would it keep? The idea of a community storytelling space — where local voices and shared memory sit at the centre — came before any interface sketch.\n\nThe design spent most of its time on quiet moments: the pause between two stories, the pace of a transition, the way a piece of ambient audio is allowed to end instead of being cut off. The content structure has to be firm so the emotions are free to wander — a trade worth making.",
    },
    sections: [
      {
        vi: {
          heading: "Nhịp đọc trước, giao diện sau",
          bodyMarkdown:
            "Vọng không bắt đầu từ wireframe mà từ một bản nhịp: một câu chuyện dài bao lâu khi được đọc thành tiếng, khoảng nghỉ giữa hai câu chuyện cần sâu bao nhiêu, và một đoạn ghi âm của người lạ có được phép kết thúc bằng im lặng thay vì nhạc lặp. Những quyết định nhỏ này định hình toàn bộ giao diện phía sau.\n\nChữ được chọn để đọc chậm, không để quét nhanh; chuyển cảnh đủ chậm để nhận ra nhưng không đủ chậm để gây khó chịu; và phần âm thanh ambient biết cách im lặng. Mỗi khi một chi tiết giao diện bắt đầu “nhúc nhích” chỉ vì có thể, nó bị gỡ ra; nhịp đọc là thứ được bảo vệ đầu tiên, mọi thứ khác xếp sau.",
        },
        en: {
          heading: "Reading rhythm first, interface second",
          bodyMarkdown:
            "Vọng did not start from wireframes; it started from a rhythm sheet: how long a story lasts when read aloud, how deep the pause between two stories should sit, and whether a stranger's voice recording is allowed to end in silence rather than looping music. These small decisions shaped every interface choice that followed.\n\nType was chosen for slow reading, not fast scanning; transitions are slow enough to notice but never slow enough to annoy; and the ambient layer knows how to be quiet. Whenever an interface detail started “moving” simply because it could, it came out; the reading rhythm is the first thing protected, and everything else queues behind it.",
        },
      },
      {
        vi: {
          heading: "Cấu trúc chắc để cảm xúc tự do",
          bodyMarkdown:
            "Phần cảm xúc của Vọng chỉ hoạt động vì phần kỹ thuật bên dưới không cảm xúc. Mỗi câu chuyện thuộc về một địa phương và một thời điểm; luồng xuất bản đi qua một lớp kiểm duyệt nhẹ trước khi đến người đọc; và toàn bộ nội dung được tải theo cách giữ cho thiết bị nhỏ mát rượi ngay cả khi danh sách dài.\n\nDự án đang trong giai đoạn thực hiện với một nhóm cộng đồng đầu tiên. Bước kế tiếp không phải thêm tính năng mà là thử nghiệm nhịp đọc với người thật: nghe họ kể lại một câu chuyện họ vừa đọc, và ghi lại chỗ nào khoảng lặng bị phá vỡ. Nếu nhịp giữ được, phần còn lại của lộ trình sẽ đi nhanh hơn nhiều so với dự kiến.",
        },
        en: {
          heading: "A firm frame for free emotions",
          bodyMarkdown:
            "Vọng's emotional layer only works because the layer underneath it refuses to be emotional. Every story belongs to a place and a moment; the publishing flow passes through a light moderation step before it reaches a reader; and all content loads in a way that keeps small devices cool even on long lists.\n\nThe project is in progress with a first community group. The next step is not another feature but a live test of the reading rhythm: listening to people retell a story they just finished, and noting where the silence broke. If the rhythm holds, the rest of the roadmap moves much faster than planned.",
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
      shortSummary: "Một danh tính số vận hành như một ấn phẩm",
      category: "Danh tính số · Creative code",
      description:
        "Portfolio thử nghiệm kết hợp hệ thống CMS tự quản, song ngữ VI/EN, âm thanh ambient sinh trực tiếp và ngôn ngữ biên tập lấy cảm hứng từ ấn phẩm in.",
      highlight:
        "Giữ trọn tinh thần “calm over spectacle”: loại bỏ gánh nặng WebGL để trang mở tức thì trên mọi thiết bị mà vẫn giữ nguyên chiều sâu nghề.",
      role: "Creative developer",
      focus: "Interaction",
      statusLabel: "Live concept",
      orbitLabel: "Bản in III",
    },
    en: {
      title: "Nian ID",
      shortSummary: "A digital identity that behaves like a print edition",
      category: "Digital identity · Creative code",
      description:
        "An experimental portfolio combining a self-hosted CMS, bilingual VI/EN content, live procedural ambient audio, and print-inspired editorial restraint.",
      highlight:
        "Honors “calm over spectacle”: drops WebGL weight so pages open instantly on any device while keeping full craft depth.",
      role: "Creative developer",
      focus: "Interaction",
      statusLabel: "Live concept",
      orbitLabel: "Plate III",
    },
    context: {
      vi: "Trang này tồn tại vì một sự bất mãn cụ thể: hầu hết portfolio là một trang dài để cuộn, còn bản thân cách làm việc — thứ tạo nên chất lượng của công việc — lại vắng mặt hoàn toàn. Nian ID biến hồ sơ cá nhân thành một ấn phẩm có thể lật giở, nơi mỗi dự án là một mục lục rõ ràng dẫn thẳng vào bài tiểu luận.\n\nBản nhạc được sinh ra ngay trong trình duyệt từ Web Audio API, hai ngôn ngữ Việt — Anh ngang hàng nhau ngay từ lớp dữ liệu, và không có chi tiết nào tồn tại chỉ để phô diễn kỹ xảo.",
      en: "This site exists because of one specific frustration: most portfolios are a long page to scroll, while the way the work actually gets made is entirely absent. Nian ID turns the profile into a calm editorial dossier where every project opens directly into an essay.\n\nAmbient music is synthesized live in the browser via Web Audio, Vietnamese and English stand as equal content surfaces, and nothing exists purely for visual spectacle.",
    },
    sections: [
      {
        vi: {
          heading: "Bình tĩnh hơn là phô diễn",
          bodyMarkdown:
            "Sau nhiều vòng lặp, quyết định rõ ràng nhất là tách trải nghiệm đọc khỏi gánh nặng dựng hình 3D. Khi bỏ WebGL, trang mở gần như tức thì trên cả điện thoại cấu hình thấp, pin không nóng, và người đọc đến thẳng với chữ, ảnh và lập luận thiết kế.\n\nNền giấy ấm `#f1ece3`, mực trầm `#17140f`, thước kẻ 1px và cặp chữ Newsreader + Be Vietnam Pro đủ sức mang lại bản sắc riêng mà không cần một cảnh quay nào chiếm chỗ của nội dung.",
        },
        en: {
          heading: "Calm over spectacle",
          bodyMarkdown:
            "After several iterations, the clearest architectural cut was removing the 3D WebGL overhead. Without GPU weight, the site opens immediately even on low-end phones, bringing visitors straight to typography, imagery, and design reasoning.\n\nWarm bone paper `#f1ece3`, deep ink `#17140f`, 1px hairline rules, and Newsreader paired with Be Vietnam Pro carry the entire identity without competing with the writing.",
        },
      },
      {
        vi: {
          heading: "Mỗi chi tiết là một bằng chứng",
          bodyMarkdown:
            "Nian ID tự đặt một tiêu chí hẹp: không có chi tiết nào chỉ để trang trí. Bảng chỉ mục cho xem trước bằng CSS thuần không cần JavaScript nặng; trình phát âm thanh sinh trực tiếp từ vài tần số sine và triangle; và toàn bộ hộp thoại giữ chuẩn focus cùng phím Escape.\n\nNếu một portfolio nói rằng nó cẩn thận với chi tiết và tôn trọng thời gian của người đọc, thì chính trang đó phải là bằng chứng đầu tiên.",
        },
        en: {
          heading: "Every detail is evidence",
          bodyMarkdown:
            "Nian ID holds itself to a narrow standard: no detail exists purely as decoration. The index ledger previews plates via pure CSS; ambient tracks generate from simple oscillator recipes; and every sheet honors Escape and keyboard focus.\n\nIf a portfolio claims to care about craft and respect the reader's time, the site itself must be the first piece of evidence.",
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
      shortSummary: "Dữ liệu phức tạp, quyết định bình tĩnh hơn",
      category: "Sản phẩm dữ liệu · Vận hành",
      description:
        "Một concept dashboard giúp các nhóm nhỏ đọc tín hiệu vận hành quan trọng mà không bị ngợp bởi biểu đồ, trạng thái và thông báo liên tục.",
      highlight:
        "Thiết kế lại thứ bậc thông tin quanh quyết định cần đưa ra, thay vì quanh số lượng dữ liệu hệ thống có thể hiển thị.",
      role: "Product designer",
      focus: "Clarity",
      statusLabel: "Case study",
      orbitLabel: "Lớp quyết định",
    },
    en: {
      title: "Signal Room",
      shortSummary: "Complex data, calmer decisions",
      category: "Data product · Operations",
      description:
        "A dashboard concept helping small teams read operational signals without drowning in charts, states, and constant alerts.",
      highlight:
        "Reframed information hierarchy around decisions to make, not around the volume of data available to display.",
      role: "Product designer",
      focus: "Clarity",
      statusLabel: "Case study",
      orbitLabel: "Decision layer",
    },
    context: {
      vi: "Signal Room bắt đầu từ một cảnh thường gặp ở các nhóm nhỏ: quá ít người phải gác quá nhiều bảng số liệu, và cái họ thiếu không phải dữ liệu mà là sự bình tĩnh để đọc chúng. Concept này tự đặt một giới hạn cứng ngay từ đầu — màn hình chính chỉ được trả lời một câu hỏi duy nhất: hôm nay có việc gì cần chú ý không?\n\nMọi biểu đồ, trạng thái hay cảnh báo muốn xuất hiện đều phải phục vụ câu hỏi ấy. Phần còn lại của dữ liệu vẫn tồn tại, nhưng được đẩy xuống một lớp xa hơn — nơi nó luôn sẵn sàng khi được gọi, mà không đứng giữa người dùng và quyết định của họ.",
      en: "Signal Room started from a familiar scene in small teams: too few people guarding too many dashboards, and what they lack is not data but the calm to read it. The concept sets itself one hard limit from the start — the main screen answers a single question only: is there anything that needs attention today?\n\nEvery chart, status, or alert that wants on screen has to serve that question. The rest of the data still exists, but lives a layer deeper — always ready when called for, never standing between the user and their decision.",
    },
    sections: [
      {
        vi: {
          heading: "Lớp quyết định",
          bodyMarkdown:
            "Cả Signal Room được tổ chức quanh một ranh giới: lớp quyết định và lớp dữ liệu. Màn hình chính chỉ chứa những gì có thể thay đổi quyết định hôm nay; thứ còn lại, dù đẹp đến đâu, nằm ở lớp dưới, nơi nó luôn tìm được nhưng không bao giờ tự chen vào. Một cảnh báo muốn lên màn hình chính phải trả lời được: “nếu bỏ qua điều này, điều gì sẽ vỡ?”. Không trả lời được thì nó thành một dòng tình trạng, đúng nghĩa đen.\n\nRanh giới ấy cũng là công cụ cắt tính năng hiệu quả nhất. Mọi mẫu thiết kế mới đều bị hỏi lại cùng một câu, và phần lớn các biểu đồ “đẹp để có”, thứ làm các dashboard khác ngộp thở — biến mất ngay từ bản nháp đầu tiên.",
        },
        en: {
          heading: "The decision layer",
          bodyMarkdown:
            "All of Signal Room is organized around one boundary: the decision layer and the data layer. The main screen holds only what can change today's decision; everything else, however pretty, lives one layer down, where it is always findable and never self-nominating. An alert that wants the main screen has to answer a question first: “if this is ignored, what breaks?”. No answer, and it stays a status line — literally.\n\nThat boundary doubles as the most effective feature cut. Every new mock gets asked the same question, and most of the “nice to have” charts, the things that make other dashboards suffocate — disappear by the first draft.",
        },
      },
      {
        vi: {
          heading: "Một concept, trung thực về giới hạn",
          bodyMarkdown:
            "Signal Room là một case study thiết kế, không phải một sản phẩm đã triển khai, và trang này cố tình nói rõ điều đó. Những gì tồn tại là luồng thiết kế đầy đủ: phác thảo giấy, prototype có thể bấm, và một kịch bản “sáng thứ Hai” dùng để kiểm tra xem màn hình chính có thật sự trả lời đúng một câu hỏi hay không.\n\nBài học lớn nhất từ concept này không nằm ở các màn hình mà ở cái giá của sự bình tĩnh: để một màn hình được im lặng, rất nhiều dữ liệu phải chấp nhận đứng sau. Đó là một sự đánh đổi mà không phải nhóm nào cũng sẵn sàng, nhưng với những nhóm quá ít người, mình tin nó là sự đánh đổi đúng.",
        },
        en: {
          heading: "A concept, honest about its limits",
          bodyMarkdown:
            "Signal Room is a design case study, not a shipped product, and this page is deliberate about saying so. What exists is a complete design flow: paper sketches, a clickable prototype, and a “Monday morning” scenario used to check whether the main screen really answers exactly one question.\n\nThe biggest lesson from the concept is not on the screens; it is the price of calm: for one screen to stay quiet, a great deal of data has to agree to stand behind it. That is a trade not every team is ready to make, but for teams with too few hands, I believe it is the right one.",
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
      shortSummary: "Những thử nghiệm nhỏ sau khi trời tối",
      category: "Creative lab · Liên tục",
      description:
        "Tập hợp những thử nghiệm nhỏ với đồ họa thủ tục, âm thanh ambient và các tương tác web có nhịp điệu chậm hơn phần còn lại của internet.",
      highlight:
        "Giữ một vùng chơi tự do để thử chất liệu mới, sau đó đưa những khám phá hữu ích trở lại sản phẩm thật.",
      role: "Designer / Maker",
      focus: "Curiosity",
      statusLabel: "Đang tiếp diễn",
      orbitLabel: "Sau giờ làm",
    },
    en: {
      title: "Quiet Hours",
      shortSummary: "Small experiments after dark",
      category: "Creative lab · Ongoing",
      description:
        "A collection of small experiments with procedural graphics, ambient sound, and web interactions moving at a slower rhythm.",
      highlight:
        "Keeps a free space for new materials, then carries useful discoveries back into real products.",
      role: "Designer / Maker",
      focus: "Curiosity",
      statusLabel: "Ongoing",
      orbitLabel: "After hours",
    },
    context: {
      vi: "Quiet Hours là nơi mình quay về sau giờ làm, khi không còn deadline nào đặt ra yêu cầu. Những thử nghiệm ở đây nhỏ và chậm: một hiệu ứng đồ họa thủ tục chạy suốt một đêm, một bản nhạc ambient sinh ra từ vài tần số, một cú kéo-thả có nhịp cảm giác khác hẳn những gì mình làm ban ngày.\n\nKhông thử nghiệm nào ở đây có nghĩa vụ trở thành sản phẩm. Nhưng một vài khám phá — về nhịp chuyển động, về khoảng lặng, về chất liệu giấy — đã lặng lẽ tìm đường quay lại những dự án thật. Đó chính là lý do khu chơi này được giữ mở.",
      en: "Quiet Hours is where I return after working hours, when no deadline is setting the agenda. The experiments here are small and slow: a procedural graphic that runs all night, an ambient track grown from a few frequencies, a drag interaction whose rhythm feels nothing like my daytime work.\n\nNone of these experiments owe anyone a product. But a few discoveries — about the pace of motion, about silence, about the texture of paper — have quietly found their way back into real projects. That is exactly why this playground stays open.",
    },
    sections: [
      {
        vi: {
          heading: "Chất liệu của những giờ chậm",
          bodyMarkdown:
            "Mỗi thử nghiệm ở Quiet Hours bắt đầu từ một chất liệu chứ không phải một mục tiêu. Đồ họa thủ tục chạy qua đêm dạy mình về thời gian của ánh sáng; vài tần số sine chồng lên nhau dạy về độ dày của không gian âm thanh; và một cú kéo-thả được tinh chỉnh cả tuần chỉ để tìm điểm mà lực kháng bắt đầu “nói chuyện”. Không thử nghiệm nào trong số này có chỉ tiêu hoàn thành.\n\nCách làm việc ban đêm này cũng có kỷ luật riêng của nó: mỗi thử nghiệm được ghi lại bằng đúng một đoạn mô tả và một bản ghi ngắn, đủ để nhớ lại cảm giác, không đủ để biến thành nghĩa vụ. Khu chơi giữ được sự tự do chính vì những gì nó sản xuất ra rất nhỏ.",
        },
        en: {
          heading: "Materials for slow hours",
          bodyMarkdown:
            "Every Quiet Hours experiment starts from a material, not a goal. An overnight procedural graphic teaches the timing of light; a few stacked sine tones teach the thickness of a soundspace; and a single drag interaction gets tuned for a week just to find the point where resistance starts to “speak”. None of these experiments carry a deadline.\n\nThe night-time practice keeps its own discipline, too: each experiment is logged with exactly one paragraph and one short capture, enough to recall the feeling, not enough to turn it into an obligation. The playground stays free precisely because what it produces stays small.",
        },
      },
      {
        vi: {
          heading: "Những gì tìm đường quay lại",
          bodyMarkdown:
            "Quy tắc tốt nghiệp của Quiet Hours rất hẹp: một khám phá chỉ được quay lại sản phẩm thật khi nó giải được một vấn đề thật — không phải khi nó trông ấn tượng. Chỉ riêng quy tắc này đã loại phần lớn những gì đẹp nhưng vô dụng, và giữ cho khu chơi không biến thành showreel.\n\nHiện tại vẫn đang trong giờ chơi. Vài đường dẫn đang được lần theo — về nhịp chuyển động, về khoảng lặng trong âm thanh, về chất liệu giấy của những tài liệu đọc dài — nhưng chưa cái nào đủ chín để nói chuyện một cách nghiêm túc. Đúng như cái tên: những gì ở đây đáng giá nhất thường đến sau giờ làm, và không bao giờ đến vì bị hối.",
        },
        en: {
          heading: "What found its way back",
          bodyMarkdown:
            "Quiet Hours has a narrow graduation rule: a discovery may return to a real product only when it solves a real problem — never because it looks impressive. That single rule filters out most of what is beautiful but useless, and keeps the playground from curdling into a showreel.\n\nFor now, these are still after-hours. A few threads are being followed — about the pace of motion, about silence in sound, about the paper texture of long documents — but none is ripe enough to talk about seriously. Just like the name says: what matters here tends to arrive after working hours, and never on demand.",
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
      set: { email: "hello@nian.id", location: "Vietnam", timezone: "UTC+7" },
    });

  for (const translation of [
    {
      profileId: PROFILE_ID,
      locale: "vi" as const,
      displayName: "Nian Nguyen",
      professionalTitle: "Creative technologist",
      availabilityLabel: "Sẵn sàng cho những hợp tác có chiều sâu",
      heroEyebrow: "№ 04 · BẢN GIẤY 2026",
      heroTitle: "Ý tưởng, hệ thống & những chi tiết nhỏ",
      heroAccent: "trên nền giấy tĩnh lặng.",
      heroIntro:
        "Mình thiết kế và xây dựng những sản phẩm số rõ ràng, có chiều sâu — nơi công nghệ phức tạp trở nên gần gũi và đáng tin cậy hơn.",
      seoTitle: "Nian — Hồ sơ biên tập & Mục lục dự án",
      seoDescription:
        "Portfolio biên tập của Nian Nguyen — nơi sản phẩm, hệ thống thiết kế và creative code được trình bày trên nền giấy tĩnh lặng.",
    },
    {
      profileId: PROFILE_ID,
      locale: "en" as const,
      displayName: "Nian Nguyen",
      professionalTitle: "Creative technologist",
      availabilityLabel: "Available for thoughtful collaborations",
      heroEyebrow: "№ 04 · PAPER EDITION 2026",
      heroTitle: "Ideas, systems & tiny details",
      heroAccent: "set on quiet paper.",
      heroIntro:
        "I design and build clear, thoughtful digital products where complex technology becomes more approachable and dependable.",
      seoTitle: "Nian — Editorial Dossier & Paper Index",
      seoDescription:
        "Nian Nguyen's editorial portfolio of digital products, design systems, and creative code set on quiet paper.",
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

  await tx.insert(aboutPages).values({ id: ABOUT_ID, profileId: PROFILE_ID }).onConflictDoNothing();
  await tx
    .insert(aboutTranslations)
    .values([
      {
        aboutPageId: ABOUT_ID,
        locale: "vi",
        eyebrow: "Thêm một chút bối cảnh",
        heading: "Về Nian",
        lead: "Mình biến những vấn đề nhiều lớp thành sản phẩm số bình tĩnh, rõ ràng và đáng nhớ.",
        bodyMarkdown:
          "Điểm giao mình yêu thích nằm giữa **product thinking**, **interface design** và **engineering**. Mình quan tâm đến những chi tiết nhỏ, nhưng luôn bắt đầu từ bức tranh hệ thống.",
        quote: "Công nghệ nên bớt giống máy móc và giống một căn phòng đủ sáng hơn.",
      },
      {
        aboutPageId: ABOUT_ID,
        locale: "en",
        eyebrow: "A little more context",
        heading: "About Nian",
        lead: "I turn layered problems into digital products that feel calm, clear, and memorable.",
        bodyMarkdown:
          "My favorite intersection sits between **product thinking**, **interface design**, and **engineering**. I care about tiny details, but always start from the system around them.",
        quote: "Technology should feel less like machinery and more like a well-lit room.",
      },
    ])
    .onConflictDoNothing();

  await tx
    .insert(aboutStats)
    .values([
      {
        id: "20000000-0000-4000-8000-000000000001",
        aboutPageId: ABOUT_ID,
        value: "5+",
        labelVi: "Năm làm sản phẩm số",
        labelEn: "Years making digital things",
        sortOrder: 1,
      },
      {
        id: "20000000-0000-4000-8000-000000000002",
        aboutPageId: ABOUT_ID,
        value: "∞",
        labelVi: "Sự tò mò vẫn còn đầy",
        labelEn: "Curiosity still in stock",
        sortOrder: 2,
      },
    ])
    .onConflictDoNothing();

  for (const [index, [slug, kind, nameEn, nameVi]] of capabilitySeed.entries()) {
    const id = `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    await tx
      .insert(capabilities)
      .values({ id, slug, kind, sortOrder: index })
      .onConflictDoNothing();
    await tx
      .insert(capabilityTranslations)
      .values([
        { capabilityId: id, locale: "vi", name: nameVi },
        { capabilityId: id, locale: "en", name: nameEn },
      ])
      .onConflictDoNothing();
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
      .onConflictDoNothing();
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

  await tx
    .insert(tracks)
    .values([
      {
        id: "60000000-0000-4000-8000-000000000001",
        slug: "midnight-orbit",
        title: "Midnight Orbit",
        artist: "Ambient sketch · generated live",
        sourceType: "procedural",
        durationSeconds: 204,
        hue: 0,
        recipe: recipe([110, 164.81, 220], 0),
        sortOrder: 1,
      },
      {
        id: "60000000-0000-4000-8000-000000000002",
        slug: "blue-hour-signals",
        title: "Blue Hour Signals",
        artist: "Soft synth · generated live",
        sourceType: "procedural",
        durationSeconds: 238,
        hue: 42,
        recipe: recipe([98, 146.83, 196], 42),
        sortOrder: 2,
      },
      {
        id: "60000000-0000-4000-8000-000000000003",
        slug: "rain-on-europa",
        title: "Rain on Europa",
        artist: "Slow texture · generated live",
        sourceType: "procedural",
        durationSeconds: 192,
        hue: 88,
        recipe: recipe([82.41, 123.47, 164.81], 88),
        sortOrder: 3,
      },
    ])
    .onConflictDoNothing();
});

await postgresClient.end();
log.info("seeded bilingual portfolio content");
