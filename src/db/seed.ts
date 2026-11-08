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
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    slug: "nian-id",
    year: "2026",
    bodyKey: "mars" as BodyKey,
    vi: {
      title: "Nian ID",
      shortSummary: "Một danh tính số vận hành như một nơi chốn",
      category: "Danh tính số · Creative code",
      description:
        "Portfolio thử nghiệm biến hồ sơ cá nhân thành một không gian có thể khám phá, nơi dự án, sở thích và tính cách cùng tồn tại trên một quỹ đạo.",
      highlight:
        "Dùng chuyển động, âm thanh và dữ liệu quỹ đạo như một phần của câu chuyện — không chỉ là lớp trang trí cho landing page.",
      role: "Creative developer",
      focus: "Interaction",
      statusLabel: "Live concept",
      orbitLabel: "Bạn đang ở đây",
    },
    en: {
      title: "Nian ID",
      shortSummary: "An identity that behaves like a place",
      category: "Digital identity · Creative code",
      description:
        "An experimental portfolio that turns a profile into an explorable place where projects, interests, and personality share an orbit.",
      highlight:
        "Uses motion, sound, and orbital data as part of the story rather than decorative effects on a landing page.",
      role: "Creative developer",
      focus: "Interaction",
      statusLabel: "Live concept",
      orbitLabel: "You are here",
    },
    context: {
      vi: "Trang này tồn tại vì một sự bất mãn cụ thể: hầu hết portfolio là một trang dài để cuộn, còn bản thân cách làm việc — thứ tạo nên chất lượng của công việc — lại vắng mặt hoàn toàn. Nian ID thử làm điều ngược lại: biến chính trang giới thiệu thành một sản phẩm có thể khám phá, nơi mỗi dự án là một thiên thể trên một quỹ đạo có thật.\n\nVị trí các hành tinh tính từ dữ liệu thiên văn công khai, bản nhạc được sinh ra ngay trong trình duyệt, và thời gian có thể được vặn chậm lại một cách chủ đích. Không có gì ở đây là trang trí: mỗi chi tiết tương tác cũng là một bằng chứng cho cách mình làm việc.",
      en: "This site exists because of one specific frustration: most portfolios are a long page to scroll, while the way the work actually gets made — the part that gives it quality — is entirely absent. Nian ID tries the opposite: it turns the introduction into a product you can explore, where every project is a body on a real orbit.\n\nPlanet positions are computed from public astronomical data, the music is generated inside the browser, and time can be slowed down on purpose. Nothing here is decoration: every interactive detail doubles as evidence of how I work.",
    },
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

  await tx
    .insert(profileTranslations)
    .values([
      {
        profileId: PROFILE_ID,
        locale: "vi",
        displayName: "Nian Nguyen",
        professionalTitle: "Creative technologist",
        availabilityLabel: "Sẵn sàng cho những hợp tác có chiều sâu",
        heroEyebrow: "Xin chào từ một góc yên tĩnh của internet",
        heroTitle: "Ý tưởng, hệ thống & những chi tiết nhỏ",
        heroAccent: "đều ở trên quỹ đạo.",
        heroIntro:
          "Mình thiết kế và xây dựng những sản phẩm số rõ ràng, có chiều sâu — nơi công nghệ phức tạp trở nên gần gũi và thú vị hơn.",
        seoTitle: "Nian — Portfolio tương tác trên quỹ đạo",
        seoDescription:
          "Portfolio của Nian Nguyen, nơi sản phẩm, thiết kế và creative technology cùng tồn tại trong một Hệ Mặt Trời tương tác.",
      },
      {
        profileId: PROFILE_ID,
        locale: "en",
        displayName: "Nian Nguyen",
        professionalTitle: "Creative technologist",
        availabilityLabel: "Available for thoughtful collaborations",
        heroEyebrow: "Hello from a quiet corner of the web",
        heroTitle: "Ideas, systems & tiny details",
        heroAccent: "all in orbit.",
        heroIntro:
          "I design and build clear, thoughtful digital products where complex technology becomes more approachable and memorable.",
        seoTitle: "Nian — Interactive portfolio in orbit",
        seoDescription:
          "Nian Nguyen's portfolio, where products, design, and creative technology share an interactive Solar System.",
      },
    ])
    .onConflictDoNothing();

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
  }

  const firstCapabilityId = "30000000-0000-4000-8000-000000000001";
  await tx
    .insert(projectCapabilities)
    .values(
      projectSeed.map((project) => ({ projectId: project.id, capabilityId: firstCapabilityId })),
    )
    .onConflictDoNothing();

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
