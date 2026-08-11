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
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    slug: "quiet-hours",
    year: "Always",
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
    await tx
      .insert(projectTranslations)
      .values(
        (["vi", "en"] as const).map((locale) => ({
          projectId: project.id,
          locale,
          ...project[locale],
          seoTitle: `${project[locale].title} — Nian`,
          seoDescription: project[locale].description,
        })),
      )
      .onConflictDoNothing();
    await tx
      .insert(projectPlanetMappings)
      .values({ projectId: project.id, bodyKey: project.bodyKey, sortOrder: index + 1 })
      .onConflictDoNothing();

    const sectionId = `40000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    await tx
      .insert(projectSections)
      .values({ id: sectionId, projectId: project.id, kind: "text", sortOrder: 1 })
      .onConflictDoNothing();
    await tx
      .insert(projectSectionTranslations)
      .values([
        {
          sectionId,
          locale: "vi",
          heading: "Bối cảnh",
          bodyMarkdown: `${project.vi.description}\n\n**Điểm tạo khác biệt:** ${project.vi.highlight}`,
        },
        {
          sectionId,
          locale: "en",
          heading: "Context",
          bodyMarkdown: `${project.en.description}\n\n**What moved the needle:** ${project.en.highlight}`,
        },
      ])
      .onConflictDoNothing();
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
