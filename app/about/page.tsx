import React from "react";
import Link from "next/link";
import "../styles/Aaa.css";

const sections = [
  {
    id: "who-we-are",
    title: "Who We Are",
    content: (
      <>
        <p>
          <strong>AshiCoder</strong> is an online coding education platform built to make learning
          to program simple, practical, and accessible. We help beginners write their first line of
          code and help experienced learners sharpen their skills through structured courses,
          hands-on practice, and honest feedback.
        </p>
        <p>
          We believe anyone can learn to code with the right guidance, a clear path, and enough
          practice. Our platform is designed around that idea: less confusion, more building.
        </p>
      </>
    ),
  },
  {
    id: "our-mission",
    title: "Our Mission",
    content: (
      <>
        <p>
          Our mission is to deliver quality coding education that is easy to follow, affordable to
          start, and focused on real skills rather than memorizing syntax.
        </p>
        <div className="highlightBox">
          <strong>🎯 What drives us</strong>
          Every lesson, quiz, and assignment on AshiCoder is built to help you go from
          &quot;I understand it&quot; to &quot;I can build it&quot;.
        </div>
      </>
    ),
  },
  {
    id: "what-we-offer",
    title: "What We Offer",
    content: (
      <>
        <p>
          Everything on AshiCoder is built around a single goal: helping you learn by doing.
        </p>
        <div className="cardGrid">
          <div className="infoCard">
            <h5>📚 Structured Courses</h5>
            <p>Step-by-step lessons that take you from the fundamentals to real-world programming concepts.</p>
          </div>
          <div className="infoCard">
            <h5>💻 Online Compilers</h5>
            <p>Write, run, and test code right in your browser, with no setup or installation needed.</p>
          </div>
          <div className="infoCard">
            <h5>📝 Quizzes &amp; Assignments</h5>
            <p>Test your understanding, practice what you learn, and get tailored feedback on your work.</p>
          </div>
          <div className="infoCard">
            <h5>🏅 Certificates</h5>
            <p>Complete a course and earn a certificate to showcase your progress and achievements.</p>
          </div>
        </div>
      </>
    ),
  },
  {
    id: "how-we-teach",
    title: "How We Teach",
    content: (
      <>
        <p>
          We keep learning practical and distraction-free. Our approach is based on a few simple
          principles:
        </p>
        <ul className="list">
          <li><span className="listDot"></span><span><strong>Learn by Doing:</strong> Every concept is paired with code you can run and edit yourself.</span></li>
          <li><span className="listDot"></span><span><strong>Clear Explanations:</strong> We break complex topics into small, easy-to-digest lessons.</span></li>
          <li><span className="listDot"></span><span><strong>Progress You Can See:</strong> Track quiz scores, submissions, and course completion in one place.</span></li>
          <li><span className="listDot"></span><span><strong>Personalized Path:</strong> Course recommendations that adapt to how you learn and what you finish.</span></li>
          <li><span className="listDot"></span><span><strong>Support When You&apos;re Stuck:</strong> Our team is here to answer your questions and help you move forward.</span></li>
        </ul>
      </>
    ),
  },
  {
    id: "our-values",
    title: "Our Values",
    content: (
      <>
        <p>
          The way we build AshiCoder is guided by a few values that we hold ourselves to.
        </p>
        <div className="cardGrid">
          <div className="infoCard">
            <h5>🌱 Accessibility</h5>
            <p>Quality education should be open to learners everywhere, whatever their background or experience.</p>
          </div>
          <div className="infoCard">
            <h5>🔒 Privacy &amp; Trust</h5>
            <p>We collect only what we need and never sell your personal data. Read our Privacy Policy for details.</p>
          </div>
          <div className="infoCard">
            <h5>✨ Quality</h5>
            <p>We keep improving our curriculum and platform based on how learners actually use them.</p>
          </div>
          <div className="infoCard">
            <h5>🤝 Community</h5>
            <p>Learning is better together. We aim to build a respectful, encouraging space for every learner.</p>
          </div>
        </div>
      </>
    ),
  },
  {
    id: "who-its-for",
    title: "Who It's For",
    content: (
      <>
        <p>
          AshiCoder is designed for learners aged <strong>13 and above</strong>, including:
        </p>
        <ul className="list">
          <li><span className="listDot"></span><span><strong>Complete Beginners:</strong> Start from zero and build a strong foundation.</span></li>
          <li><span className="listDot"></span><span><strong>Students:</strong> Support your school or college coursework with extra practice.</span></li>
          <li><span className="listDot"></span><span><strong>Career Switchers:</strong> Pick up in-demand programming skills at your own pace.</span></li>
          <li><span className="listDot"></span><span><strong>Working Developers:</strong> Brush up on a language or explore a new one.</span></li>
        </ul>
      </>
    ),
  },
];

const toc = sections.map((s) => ({ id: s.id, title: s.title }));

const About = () => {
  return (
    <div className="page">

      {/* HERO */}
      <div className="hero">
        <div className="heroBadge">
          <span></span> About Us
        </div>
        <h1 className="heroTitle">
          About <span>AshiCoder</span>
        </h1>
        <div className="heroMeta">
          <span>💡 Learn. Code. Build.</span>
          <span className="heroDivider">|</span>
          <span>🎓 Coding education for everyone</span>
          <span className="heroDivider">|</span>
          <span>📖 ~3 min read</span>
        </div>
      </div>

      {/* LAYOUT */}
      <div className="layout">

        {/* SIDEBAR */}
        <aside className="sidebar">
          <div className="sidebarTitle">Table of Contents</div>
          <ul className="tocList">
            {toc.map((item, i) => (
              <li key={i}>
                <a href={`#${item.id}`}>{item.title}</a>
              </li>
            ))}
          </ul>
        </aside>

        {/* CONTENT */}
        <main className="content">

          <div className="highlightBox">
            <strong>📋 In a Nutshell</strong>
            AshiCoder is a coding education platform where you learn programming through
            structured courses, hands-on practice, and real feedback, all in one place.
          </div>

          {sections.map((sec, i) => (
            <div key={i}>
              <section className="section" id={sec.id}>
                <div className="sectionHeader">
                  <div className="sectionNum">{String(i + 1).padStart(2, "0")}</div>
                  <h2 className="sectionTitle">{sec.title}</h2>
                </div>
                <div className="sectionBody">{sec.content}</div>
              </section>
              {i < sections.length - 1 && <div className="divider"></div>}
            </div>
          ))}

          {/* CONTACT BANNER */}
          <div className="contactBanner">
            <h3>Ready to Start Learning?</h3>
            <p>
              Have a question, suggestion, or just want to say hello? Our team would love to hear
              from you.
            </p>
            <Link href="/contact" className="contactBtn">Get in Touch</Link>
          </div>

        </main>
      </div>
    </div>
  );
};

export default About;