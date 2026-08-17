import NavBar from "../components/NavBar";

import systemDiagram from "../assets/pinpoint_system_diagram.svg";

import homeScreenshot from "../assets/home-screenshot.png";
import prototypeScreenshot from "../assets/prototype-screenshot.png";
import techpackScreenshot from "../assets/techpack-screenshot.png";
import rfqScreenshot from "../assets/rfq-screenshot.png";
import messagesScreenshot from "../assets/messages-screenshot.png";

import leoPhoto from "../assets/leoPhoto.jpeg";
import dietzPhoto from "../assets/dietzPhoto.png";
import lukePhoto from "../assets/lukePhoto.jpg";
import jacobPhoto from "../assets/jacobPhoto.png";

// team info
const teamMembers = [
  {
    name: "Leo Plute",
    role: "Backend & 3D Editor",
    bio: "Hello, I am a senior at the University of Utah finishing up a Bachelor of Science in Software Development. Throughout my time in school I've built projects across the full stack, from React frontends to REST APIs to cloud deployment pipelines, but I've found myself most at home on the backend, where I enjoy designing systems, managing data flow, and solving the problems users never see. My capstone project, PinPoint, gave me the chance to go deep on that side of things, leading backend architecture, database design, and AWS deployment for a B2B platform connecting clothing designers with manufacturers. The bulk of my work lived in the API layer and database side with Supabase, but stepping into the frontend to build a Three.js powered 3D design studio ended up being one of the most fun and rewarding parts of the whole project. Outside of school I stay active through skiing, basketball, and golf. I grew up in Utah so skiing has always been a big part of my life, and I try to get out on the mountain as much as I can during the season. Outside of sports I keep it pretty simple, mostly spending time with friends and family. I'm currently seeking full time software engineering roles in the Mountain West area where I can keep growing as an engineer and contribute to a team building something meaningful.",
    email: "leoplute@gmail.com",
    linkedin: "https://www.linkedin.com/in/leo-plute-2ab9b2356",
    photo: leoPhoto,
  },
  {
    name: "Jacob Nguyen",
    role: "Data Operations & Manufacturer Matching",
    bio: "Completing my Bachelor of Science in Computer Science at the Kahlert School of Computing at the University of Utah. My interests span the full spectrum of software engineering—from building efficient backend systems and data pipelines to designing intuitive, user-focused frontend applications. I have developed multiple full-stack projects using modern technologies, including Python, FastAPI, and web scraping frameworks on the backend; PostgreSQL and Supabase for data management; and React, Tailwind CSS, JavaScript, and Vite on the frontend. My work often focuses on data-driven systems, such as large-scale scraping workflows and integrating user-generated content across platforms. Professionally, I work in data operations at Vannevar Labs, where I design and maintain scalable scraping systems, debug complex parsing logic, and help standardize data extraction processes across thousands of sources. I’ve also been actively leveraging AI to enhance both development and product experience—building features like AI-assisted filtering, guided onboarding tutorials, and intelligent workflows that improve usability and efficiency.",
    email: "jacobnguyen7@gmail.com",
    linkedin: "https://www.linkedin.com/in/jacob-nguyen-7c1h2u3d/",
    photo: jacobPhoto,
  },
  {
    name: "Jacob Dietz",
    role: "Frontend & Data Collection",
    bio: "Completing my Bachelor of Science in Software Development (BSSD) at the Kahlert School of Computing at the University of Utah, my interests span the full spectrum of software engineering, from working in command-line-driven environments with Vim to designing polished frontend systems and architecting scalable applications. I have developed multiple full-stack projects using modern technologies, including Docker, Poetry, Python, and FastAPI on the backend; PostgreSQL, MySQL, and Supabase for data management; and React, Tailwind CSS, JavaScript/TypeScript, and Vite on the frontend. Professionally, I work as a software engineer where I primarily use C# and Blazor to build and maintain applications. I've recently been leveraging AI to enhance developer productivity, especially through tools like GitHub and version control workflows that enable safe, incremental, and reliable integration of AI-generated code.",
    email: "jacobdietz2383@gmail.com",
    linkedin: "https://www.linkedin.com/in/jacob-dietz-8851b8222/",
    photo: dietzPhoto,
  },
  {
    name: "Luke Jones",
    role: "Full-Stack, Reviews, and Filtering System",
    bio: "I am a Computer Science and Computer Engineering student at the University of Utah, with academic interests in software design and systems-level programming, along with experience in embedded systems and low-level development. I have worked on a range of projects that reflect these interests, including helping develop a web platform using React, Tailwind CSS, and Vite, building a few mobile apps, and making several games. Through this experience, I’ve worked with building scalable features, creating intuitive user interfaces, and structuring applications for real-world usability. In addition, I have developed applications using TypeScript and frameworks such as Angular, Ionic, and React Native, emphasizing clean design and well-organized data flow. I have also worked with STM32 microcontrollers on embedded systems projects, implementing communication between devices and building reliable low-level functionality. I am particularly interested in emerging approaches to development, including AI-assisted programming. Through a Vibe Coding course, I have gained experience working with AI agents and learning how to effectively guide them to produce high-quality, practical results. Overall, I am motivated to continue building impactful software and expanding my skills as I build real-world systems and products.",
    email: "umyea33@gmail.com",
    linkedin: "",
    photo: lukePhoto,
  },
];

// tutorial steps
const tutorialSteps = [
  {
    title: "1. Browse & Filter Manufacturers",
    description: "Start by exploring PinPoint's manufacturer directory. Use the filter bar to narrow results by location, minimum order quantity, services, and more. When you find a manufacturer that looks promising, save them to your favorites so you can easily come back to them later.",
    screenshot: homeScreenshot,
  },
  {
    title: "2. Design Your Product in the 3D Studio",
    description: "Head to the Prototype page to bring your idea to life. Select a garment type, customize colors and materials, and drag and drop your logo directly onto the model. Rotate the model 360 degrees to get a full picture of your design before committing to samples. Save your designs to your profile to reuse and iterate on later.",
    screenshot: prototypeScreenshot,
  },
  {
    title: "3. Build a Tech Pack",
    description: "A tech pack is a document manufacturers use to understand exactly what you want produced. Fill out your product specifications on the Tech Pack page and export a professional PDF to share. Not sure what something means? The AI Consultant is available throughout to answer questions and guide you through any unfamiliar terminology.",
    screenshot: techpackScreenshot,
  },
  {
    title: "4. Send a Request for Quote",
    description: "Once you have your specs ready, send a Request for Quote directly to a manufacturer through PinPoint. Fill in your project details including material, quantity, and any additional notes, and the platform formats and delivers it automatically.",
    screenshot: rfqScreenshot,
  },
  {
    title: "5. Message Your Manufacturer",
    description: "Keep all communication with your manufacturer in one place. Share files, design references, and updates directly through PinPoint's messaging system. No need to juggle external email threads or third party apps.",
    screenshot: messagesScreenshot,
  },
];

export default function About() {
  return (
    <div className="min-h-screen bg-gray-50 md:ml-56">
      <NavBar />

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-20">

        {/* ── PROJECT OVERVIEW ── */}
        <section id="overview">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">About PinPoint</h1>
          <p className="text-lg text-gray-600 leading-relaxed">
            PinPoint is a web platform built to connect aspiring clothing designers and small brands
            with the manufacturers they need to bring their ideas to life. The traditional path to
            production is riddled with gatekeeping, confusing industry jargon, and expensive middlemen.
            PinPoint removes those barriers by putting manufacturer discovery, communication, and design
            tools all in one place.
            <br /><br />
            Users can browse and filter manufacturers by location, minimum order quantity, specialty,
            and reputation. Once they find a match, they can send a Request for Quote, message directly
            through the platform, and track the relationship over time. For designers still refining
            their vision, PinPoint includes a 3D Design Studio where they can apply colors, materials,
            and custom logos to garment models before committing to samples. An AI Consultant is
            available throughout to answer questions, explain industry terminology, and guide
            first-time entrepreneurs through the process.
            <br /><br />
            PinPoint is built with React, Tailwind CSS, and Vite on the frontend, a FastAPI Python
            backend, and Supabase for authentication, database, and file storage. It is deployed on
            AWS EC2 and accessible from any modern browser with no installation required.
          </p>
          <div className="mt-6 flex justify-center">
            <img src={systemDiagram} alt="PinPoint system architecture" className="w-full md:w-1/2 rounded-xl shadow-sm object-contain" />
          </div>
        </section>

        {/* ── TEAM ── */}
        <section id="team">
          <h2 className="text-3xl font-bold text-gray-900 mb-10">Meet the Team</h2>
          <div className="space-y-12">
            {teamMembers.map((member, i) => (
              <div
                key={member.name}
                className={`flex flex-col md:flex-row ${
                  i % 2 === 1 ? "md:flex-row-reverse" : ""
                } gap-8 items-start`}
              >
                {/* Photo + name/role above + contact below */}
                <div className="flex-shrink-0 flex flex-col items-center text-center w-56 self-center md:self-start">
                  <h3 className="text-xl font-semibold text-gray-900">{member.name}</h3>
                  <p className="text-sm text-blue-600 mb-3">{member.role}</p>
                  {member.photo ? (
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="w-56 h-56 rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="w-56 h-56 rounded-2xl bg-gray-200 flex items-center justify-center text-gray-400 text-sm">
                      Photo
                    </div>
                  )}
                  <div className="mt-3 flex flex-col gap-1 text-sm">
                    {member.email && (
                      <a href={`mailto:${member.email}`} className="text-blue-500 hover:underline">
                        {member.email}
                      </a>
                    )}
                    {member.linkedin && (
                      <a href={member.linkedin} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">
                        LinkedIn
                      </a>
                    )}
                  </div>
                </div>

                {/* Bio only */}
                <div className="flex-1">
                  <p className="text-gray-600 leading-relaxed">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── TUTORIAL ── */}
        <section id="tutorial">
          <h2 className="text-3xl font-bold text-gray-900 mb-10">User Tutorial</h2>
          <div className="space-y-16">
            {tutorialSteps.map((step, i) => (
              <div
                key={step.title}
                className={`flex flex-col-reverse md:flex-row ${
                    i % 2 === 1 ? "md:flex-row-reverse" : ""
                } gap-8 items-start`}
              >
                {/* Screenshot */}
                <div className="flex-shrink-0 w-full md:w-[480px]">
                  {step.screenshot ? (
                    <img
                      src={step.screenshot}
                      alt={step.title}
                      className="w-full rounded-xl shadow"
                    />
                  ) : (
                    <div className="w-full h-48 bg-gray-200 rounded-xl flex items-center justify-center text-gray-400 text-sm">
                      Screenshot placeholder
                    </div>
                  )}
                </div>

                {/* Text */}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-gray-500 mt-10 mb-10">
            Still have questions? The AI Consultant is available on every page for an interactive walkthrough of the site.
          </p>
        </section>

      </div>
    </div>
  );
}