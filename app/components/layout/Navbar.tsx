// "use client";
// import { useEffect, useRef, useState } from "react";
// import Link from "next/link";
// import { createPortal } from "react-dom";
// import { usePathname } from "next/navigation";

// const navItems = [
//   { label: "Home",        path: "/" },
//   { label: "C",           path: "/c/c-home/" },
//   { label: "C++",         path: "/cpp/cpp-home/" },
//   { label: "JAVA",        path: "/java/java-home/" },
//   { label: "PYTHON",      path: "/python/python-home/" },
//   // { label: "SQL",         path: "/sql/sql-home/" },
//   // { label: "HTML",        path: "/html/html-home/" },
//   // { label: "CSS",         path: "/css/css-home/" },
//   // { label: "JAVA-SCRIPT", path: "/javascript/javascript-home/" },
//   // { label: "REACT-JS",    path: "/react/react-home/" },
//   // { label: "NODE-JS",     path: "/node/node-home/" },
//   // { label: "J2EE",        path: "/j2ee/j2ee-home/" },
//   // { label: "DJANGO",      path: "/django/django-home/" },
//   // { label: "KOTLIN",      path: "/kotlin/kotlin-home/" },
//   // { label: "SWIFT",       path: "/swift/swift-home/" },
//   // { label: "RUST",        path: "/rust/rust-home/" },
//   // { label: "GO",          path: "/go/go-home/" },
//   // { label: "RUBY",        path: "/ruby/ruby-home/" },
//   // { label: "MongoDB",     path: "/mongodb/mongodb-home/" },
// ];

// // ---- Drawer buttons (Tutorials / Interview Questions / Compilers) ----
// // Har button (label) ke andar jitne chaho utne sections: har section = title + links.
// // Naya section jodna ho to sections ke andar ek aur { title, links } likh do.
// // Paths apne routes ke hisaab se badal lena.
// type NavLink = { label: string; path: string };
// type Section = { title: string; links: NavLink[] };

// const menuData: { label: string; sections: Section[] }[] = [
//   {
//     label: "Tutorials",
//     sections: [
//       {
//         title: "Programming language",
//         links: [
//           { label: "C",      path: "/c/c-home/" },
//           { label: "C++",    path: "/cpp/cpp-home/" },
//           { label: "Java",   path: "/java/java-home/" },
//           { label: "Python", path: "/python/python-home/" },
//         ],
//       },
//       // {
//       //   title: "Backend",
//       //   links: [
//       //     { label: "DBMS",    path: "/dbms/dbms-home/" },
//       //     { label: "SQL",     path: "/sql/sql-home/" },
//       //     { label: "MongoDB", path: "/mongodb/mongodb-home/" },
//       //   ],
//       // },
//       // {
//       //   title: "Web Development",
//       //   links: [
//       //     { label: "HTML",       path: "/html/html-home/" },
//       //     { label: "CSS",        path: "/css/css-home/" },
//       //     { label: "JavaScript", path: "/javascript/javascript-home/" },
//       //     { label: "React JS",   path: "/react/react-home/" },
//       //   ],
//       // },
//       // {
//       //   title: "Frameworks",
//       //   links: [
//       //     { label: "Node JS", path: "/node/node-home/" },
//       //     { label: "Django",  path: "/django/django-home/" },
//       //     { label: "J2EE",    path: "/j2ee/j2ee-home/" },
//       //   ],
//       // },
//       // {
//       //   title: "Computer Fundamentals",
//       //   links: [
//       //     { label: "Data Structure",    path: "/dsa/dsa-home/" },
//       //     { label: "Operating System",  path: "/os/os-home/" },
//       //     { label: "Computer Network",  path: "/cn/cn-home/" },
//       //   ],
//       // },
//     ],
//   },
//   {
//     label: "Practice Hub",
//     sections: [
//       {
//         title: "Interview Questions",
//         links: [
//           { label: "C Interview Questions",      path: "/c/c-interview/" },
//           { label: "C++ Interview Questions",    path: "/cpp/cpp-interview/" },
//           { label: "Java Interview Questions",   path: "/java/java-interview/" },
//           { label: "Python Interview Questions", path: "/python/python-interview/" },
//         ],
//       },
//       {
//         title: "Coding Practice",
//         links: [
//           { label: "C Coding Practice", path: "/c/c-mcq/" },
//           { label: "Cpp Coding Practice",  path: "/cpp/cpp-mcq/" },
//           { label: "Java Coding Practice", path: "/java/java-mcq/" },
//           { label: "Python Coding Practice",  path: "/python/python-mcq/" },
//         ],
//       },
//        {
//         title: "MCQ",
//         links: [
//           { label: "C MCQ", path: "/c/c-mcq/" },
//           { label: "Cpp MCQ",  path: "/cpp/cpp-mcq/" },
//           { label: "Java MCQ", path: "/java/java-mcq/" },
//           { label: "Python MCQ",  path: "/python/python-mcq/" },
//         ],
//       },
//     ],
//   },
//   {
//     label: "Tools",
//     sections: [
//       {
//         title: "Compilers",
//         links: [
//           { label: "C Compilers",      path: "/components/Compiler/C/" },
//           { label: "C++ Compilers",    path: "/components/Compiler/Cpp/" },
//           { label: "Java Compilers",   path: "/components/Compiler/Java/" },
//           { label: "Python Compilers", path: "/components/Compiler/Python/" },
          
//         ],
//       },
      
//       // {
//       //   title: "Backend",
//       //   links: [{ label: "SQL", path: "/compiler/sql/" }],
//       // },
//     ],
//   },
// ];

// // Neeche ka hissa chhedna nahi hai (menuData ko menu ke format me badalta hai)
// const dropdowns = menuData.map((m) => ({ label: m.label, groups: m.sections }));

// const handleAuthClick = () => {
//   alert("🚀 Login feature is coming soon. Stay tuned!");
// };

// // ✅ Mobile menu: CSS par depend nahi karta, sab styles yahin inline hain
// const MobileMenu = ({
//   top,
//   onNavigate,
//   menuRef,
// }: {
//   top: number;
//   onNavigate: () => void;
//   menuRef: React.Ref<HTMLDivElement>;
// }) => (
//   <div
//     ref={menuRef}
//     className="mMenu"
//     style={{
//       position: "fixed", left: 0, right: 0, top,
//       maxHeight: `calc(100vh - ${top}px)`,
//       zIndex: 9999, overflowY: "auto",
//       boxShadow: "2px 12px 24px rgba(0,0,0,0.18)",
//     }}
//   >
//     {dropdowns.map((d) => (
//       <details key={d.label} style={{ borderBottom: "2px solid #0c0b0b" }}>
//         <summary style={{ padding: "14px 16px", fontWeight: 600, cursor: "pointer" }}>
//           {d.label}
//         </summary>
//         {d.groups.map((g) => (
//           <details key={g.title}>
//             <summary style={{ padding: "10px 16px 10px 28px", fontWeight: "bold", cursor: "pointer", opacity: 0.85,color:"black", }}>
//               {g.title}
//             </summary>
//             {g.links.map((l) => (
//               <Link
//                 key={l.path}
//                 href={l.path}
//                 onClick={onNavigate}
//                 style={{ display: "block", padding: "10px 16px 10px 44px", textDecoration: "none", fontWeight: "bold" }}
//               >
//                 {l.label}
//               </Link>
//             ))}
//           </details>
//         ))}
//       </details>
//     ))}
//   </div>
// );

// interface NavProps {
//   onSidebarToggle: () => void;
//   sidebarOpen: boolean;
// }

// const Navbar = ({ onSidebarToggle, sidebarOpen }: NavProps) => {
//   const pathname = usePathname();
//   const [active, setActive] = useState<number | null>(null);
//   const navRef = useRef<HTMLElement>(null);
//   const pointerType = useRef<string>("mouse");

//   const menuRef = useRef<HTMLDivElement>(null);
//   const hamburgerRef = useRef<HTMLButtonElement>(null);

//   // ✅ Hamburger menu khula ho aur menu/hamburger ke bahar kuch bhi dabe -> band
//   useEffect(() => {
//     if (!sidebarOpen) return;
//     const onOutside = (e: PointerEvent) => {
//       const t = e.target as Node;
//       if (menuRef.current?.contains(t) || hamburgerRef.current?.contains(t)) return;
//       onSidebarToggle();
//     };
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === "Escape") onSidebarToggle();
//     };
//     document.addEventListener("pointerdown", onOutside);
//     document.addEventListener("keydown", onKey);
//     return () => {
//       document.removeEventListener("pointerdown", onOutside);
//       document.removeEventListener("keydown", onKey);
//     };
//   }, [sidebarOpen, onSidebarToggle]);

//   // Portal ke liye (sirf browser me)
//   const [mounted, setMounted] = useState(false);
//   const [menuTop, setMenuTop] = useState(0);
//   useEffect(() => setMounted(true), []);

//   // Mobile menu ko navbar ke bilkul niche rakhne ke liye
//   useEffect(() => {
//     if (!sidebarOpen) return;
//     const update = () => {
//       if (navRef.current) setMenuTop(navRef.current.getBoundingClientRect().bottom);
//     };
//     update();
//     window.addEventListener("scroll", update);
//     window.addEventListener("resize", update);
//     return () => {
//       window.removeEventListener("scroll", update);
//       window.removeEventListener("resize", update);
//     };
//   }, [sidebarOpen]);

//   // Page badalne par dropdown band
//   useEffect(() => {
//     setActive(null);
//   }, [pathname]);

//   // Bahar click/tap ya Esc dabane par band
//   useEffect(() => {
//     const onOutside = (e: Event) => {
//       if (navRef.current && !navRef.current.contains(e.target as Node)) {
//         setActive(null);
//       }
//     };
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === "Escape") setActive(null);
//     };
//     document.addEventListener("mousedown", onOutside);
//     document.addEventListener("touchstart", onOutside);
//     document.addEventListener("keydown", onKey);
//     return () => {
//       document.removeEventListener("mousedown", onOutside);
//       document.removeEventListener("touchstart", onOutside);
//       document.removeEventListener("keydown", onKey);
//     };
//   }, []);

//   const renderDrawerButtons = (variant: "ddDesktop" | "ddMobile") => (
//     <div className={`ddGroup ${variant}`}>
//       {dropdowns.map((d, i) => (
//         <button
//           key={d.label}
//           type="button"
//           className={`ddBtn ${active === i ? "ddOn" : ""}`}
//           aria-expanded={active === i}
//           aria-haspopup="true"
//           onPointerDown={(e) => { pointerType.current = e.pointerType; }}
//           onPointerEnter={(e) => {
//             pointerType.current = e.pointerType;
//             if (e.pointerType === "mouse") setActive(i); // cursor aate hi khule
//           }}
//           onClick={() =>
//             // mouse: hover se khul chuka hota hai; touch: tap se toggle
//             setActive((prev) => (prev === i && pointerType.current !== "mouse" ? null : i))
//           }
//         >
//           {d.label}
//           <span className={`ddArrow ${active === i ? "ddArrowUp" : ""}`} aria-hidden="true">▾</span>
//         </button>
//       ))}
//     </div>
//   );

//   return (
//     <nav
//       className="navbar"
//       ref={navRef}
//       onPointerLeave={(e) => {
//         if (e.pointerType === "mouse") setActive(null); // cursor hatne par band
//       }}
//     >

//       {/* TOP BAR */}
//       <div className="topbar">

//         <button
//           ref={hamburgerRef}
//           className="hamburger"
//           onClick={onSidebarToggle}
//           aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
//           aria-expanded={sidebarOpen}
//         >
//           <span
//             className="hLine"
//             style={sidebarOpen ? { transform: "rotate(45deg) translate(5px, 5px)" } : {}}
//           />
//           <span
//             className="hLine"
//             style={sidebarOpen ? { opacity: 0 } : {}}
//           />
//           <span
//             className="hLine"
//             style={sidebarOpen ? { transform: "rotate(-45deg) translate(5px, -5px)" } : {}}
//           />
//         </button>

//         <Link href="/" className="brand">Ashi-Coder</Link>

//         {/* ✅ NEW: brand aur Sign In ke beech 3 drawer buttons (desktop) */}
//         {renderDrawerButtons("ddDesktop")}

//         <div className="topbarRight">
//           <button onClick={handleAuthClick} className="btn btnSolid">Sign In</button>
//           <button onClick={handleAuthClick} className="btn btnSolid">Sign Up</button>
//         </div>

//       </div>

//       {/* NAV LINKS BAR */}
//       <div className="navlinks">
//         {navItems.map((item) => (
//           <Link
//             key={item.label}
//             href={item.path}
//             className={`link ${pathname === item.path ? "active" : ""}`}
//           >
//             {item.label}
//           </Link>
//         ))}
//       </div>

//       {/* ✅ NEW: panels navbar ke bilkul niche (anchor zero-height hai, isliye navbar ki CSS se fark nahi padta) */}
//       <div className="ddAnchor">
//       {active !== null && (
//         <div className="ddPanel" role="region" aria-label={dropdowns[active].label}>
//           <button
//             type="button"
//             className="ddClose"
//             aria-label="Close"
//             onClick={() => setActive(null)}
//           >
//             ✕
//           </button>
//           <div className="ddGroups">
//             {dropdowns[active].groups.map((g) => (
//               <div key={g.title}>
//                 <h3 className="ddTitle">{g.title}</h3>
//                 <div className="ddGrid">
//                   {g.links.map((l) => (
//                     <Link key={l.path} href={l.path} onClick={() => setActive(null)}>
//                       {l.label}
//                     </Link>
//                   ))}
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       )}

//       </div>

//       {/* ✅ NEW: hamburger dabane par mobile menu (document.body par draw hota hai) */}
//       {mounted &&
//         sidebarOpen &&
//         createPortal(
//           <MobileMenu top={menuTop} menuRef={menuRef} onNavigate={() => onSidebarToggle()} />,
//           document.body
//         )}

//     </nav>
//   );
// };

// export default Navbar;

"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Home",        path: "/" },
  { label: "C",           path: "/c/c-home/" },
  { label: "C++",         path: "/cpp/cpp-home/" },
  { label: "JAVA",        path: "/java/java-home/" },
  { label: "PYTHON",      path: "/python/python-home/" },
  { label: "PHP",         path: "/php/php-home/" },
  { label: "DSA",         path: "/dsa/dsa-home/" },
  { label: "SQL",         path: "/sql/sql-home/" },
  { label: "HTML",        path: "/html/html-home/" },
  { label: "CSS",         path: "/css/css-home/" },
  { label: "JAVA-SCRIPT", path: "/javascript/javascript-home/" },
  { label: "REACT-JS",    path: "/react/react-home/" },
  { label: "NODE-JS",     path: "/node/node-home/" },
  { label: "J2EE",        path: "/j2ee/j2ee-home/" },
  { label: "DJANGO",      path: "/django/django-home/" },
  { label: "KOTLIN",      path: "/kotlin/kotlin-home/" },
  { label: "SWIFT",       path: "/swift/swift-home/" },
  { label: "RUST",        path: "/rust/rust-home/" },
  { label: "GO",          path: "/go/go-home/" },
  { label: "RUBY",        path: "/ruby/ruby-home/" },
  { label: "MongoDB",     path: "/mongodb/mongodb-home/" },
];

// ---- Drawer buttons (Tutorials / Interview Questions / Compilers) ----
// Har button (label) ke andar jitne chaho utne sections: har section = title + links.
// Naya section jodna ho to sections ke andar ek aur { title, links } likh do.
// Paths apne routes ke hisaab se badal lena.
type NavLink = { label: string; path: string };
type Section = { title: string; links: NavLink[] };

const menuData: { label: string; sections: Section[] }[] = [
  {
    label: "Tutorials",
    sections: [
      {
        title: "Programming language",
        links: [
          { label: "C",      path: "/c/c-home/" },
          { label: "C++",    path: "/cpp/cpp-home/" },
          { label: "Java",   path: "/java/java-home/" },
          { label: "Python", path: "/python/python-home/" },
          { label: "PHP",    path: "/php/php-home/" },
          { label: "Ruby",   path: "/ruby/ruby-home/" },
          { label: "Kotlin", path: "/kotlin/kotlin-home/" },
          { label: "Swift",  path: "/swift/swift-home/" },
          { label: "Rust",   path: "/rust/rust-home/" },
          { label: "Go",     path: "/go/go-home/" },
        ],
      },
      {
        title: "Backend",
        links: [
          { label: "DBMS",    path: "/dbms/dbms-home/" },
          { label: "SQL",     path: "/sql/sql-home/" },
          { label: "MongoDB", path: "/mongodb/mongodb-home/" },
        ],
      },
      {
        title: "Web Development",
        links: [
          { label: "HTML",       path: "/html/html-home/" },
          { label: "CSS",        path: "/css/css-home/" },
          { label: "JavaScript", path: "/javascript/javascript-home/" },
          { label: "React JS",   path: "/react/react-home/" },
        ],
      },
      {
        title: "Frameworks",
        links: [
          { label: "Node JS", path: "/node/node-home/" },
          { label: "Django",  path: "/django/django-home/" },
          { label: "J2EE",    path: "/j2ee/j2ee-home/" },
        ],
      },
      {
        title: "Computer Fundamentals",
        links: [
          { label: "Data Structure", path: "/dsa/dsa-home/" },
        ],
      },
    ],
  },
  {
    label: "Practice Hub",
    sections: [
      {
        title: "Interview Questions",
        links: [
          { label: "C Interview Questions",          path: "/c/c-interview/" },
          { label: "C++ Interview Questions",        path: "/cpp/cpp-interview/" },
          { label: "Java Interview Questions",       path: "/java/java-interview/" },
          { label: "Python Interview Questions",     path: "/python/python-interview/" },
          { label: "PHP Interview Questions",        path: "/php/php-interview/" },
          { label: "DSA Interview Questions",        path: "/dsa/dsa-interview/" },
          { label: "SQL Interview Questions",        path: "/sql/sql-interview/" },
          { label: "HTML Interview Questions",       path: "/html/html-interview/" },
          { label: "CSS Interview Questions",        path: "/css/css-interview/" },
          { label: "JavaScript Interview Questions", path: "/javascript/javascript-interview/" },
          { label: "React JS Interview Questions",   path: "/react/react-interview/" },
          { label: "Node JS Interview Questions",    path: "/node/node-interview/" },
          { label: "J2EE Interview Questions",       path: "/j2ee/j2ee-interview/" },
          { label: "Django Interview Questions",     path: "/django/django-interview/" },
          { label: "Kotlin Interview Questions",     path: "/kotlin/kotlin-interview/" },
          { label: "Swift Interview Questions",      path: "/swift/swift-interview/" },
          { label: "Rust Interview Questions",       path: "/rust/rust-interview/" },
          { label: "Go Interview Questions",         path: "/go/go-interview/" },
          { label: "Ruby Interview Questions",       path: "/ruby/ruby-interview/" },
          { label: "MongoDB Interview Questions",    path: "/mongodb/mongodb-interview/" },
        ],
      },
      {
        title: "Coding Practice",
        links: [
       { label: "C Coding Practice",          path: "/c/c-coding-practice/" },
       { label: "C++ Coding Practice",        path: "/cpp/cpp-coding-practice/" },
       { label: "Java Coding Practice",       path: "/java/java-coding-practice/" },
       { label: "Python Coding Practice",     path: "/python/python-coding-practice/" },
       { label: "PHP Coding Practice",        path: "/php/php-coding-practice/" },
       { label: "DSA Coding Practice",        path: "/dsa/dsa-coding-practice/" },
       { label: "SQL Coding Practice",        path: "/sql/sql-coding-practice/" },
       { label: "HTML Coding Practice",       path: "/html/html-coding-practice/" },
       { label: "CSS Coding Practice",        path: "/css/css-coding-practice/" },
       { label: "JavaScript Coding Practice", path: "/javascript/javascript-coding-practice/" },
       { label: "React JS Coding Practice",   path: "/react/react-coding-practice/" },
       { label: "Node JS Coding Practice",    path: "/node/node-coding-practice/" },
       { label: "J2EE Coding Practice",       path: "/j2ee/j2ee-coding-practice/" },
       { label: "Django Coding Practice",     path: "/django/django-coding-practice/" },
       { label: "Kotlin Coding Practice",     path: "/kotlin/kotlin-coding-practice/" },
       { label: "Swift Coding Practice",      path: "/swift/swift-coding-practice/" },
       { label: "Rust Coding Practice",       path: "/rust/rust-coding-practice/" },
       { label: "Go Coding Practice",         path: "/go/go-coding-practice/" },
       { label: "Ruby Coding Practice",       path: "/ruby/ruby-coding-practice/" },
       { label: "MongoDB Coding Practice",    path: "/mongodb/mongodb-coding-practice/" },
        ],
      },
      {
        title: "MCQ",
        links: [
          { label: "C MCQ",          path: "/c/c-mcq/" },
          { label: "C++ MCQ",        path: "/cpp/cpp-mcq/" },
          { label: "Java MCQ",       path: "/java/java-mcq/" },
          { label: "Python MCQ",     path: "/python/python-mcq/" },
          { label: "PHP MCQ",        path: "/php/php-mcq/" },
          { label: "DSA MCQ",        path: "/dsa/dsa-mcq/" },
          { label: "SQL MCQ",        path: "/sql/sql-mcq/" },
          { label: "HTML MCQ",       path: "/html/html-mcq/" },
          { label: "CSS MCQ",        path: "/css/css-mcq/" },
          { label: "JavaScript MCQ", path: "/javascript/javascript-mcq/" },
          { label: "React JS MCQ",   path: "/react/react-mcq/" },
          { label: "Node JS MCQ",    path: "/node/node-mcq/" },
          { label: "J2EE MCQ",       path: "/j2ee/j2ee-mcq/" },
          { label: "Django MCQ",     path: "/django/django-mcq/" },
          { label: "Kotlin MCQ",     path: "/kotlin/kotlin-mcq/" },
          { label: "Swift MCQ",      path: "/swift/swift-mcq/" },
          { label: "Rust MCQ",       path: "/rust/rust-mcq/" },
          { label: "Go MCQ",         path: "/go/go-mcq/" },
          { label: "Ruby MCQ",       path: "/ruby/ruby-mcq/" },
          { label: "MongoDB MCQ",    path: "/mongodb/mongodb-mcq/" },
        ],
      },
      {
        title: "Quiz",
        links: [
          { label: "C Quiz",          path: "/c/c-quiz/" },
          { label: "C++ Quiz",        path: "/cpp/cpp-quiz/" },
          { label: "Java Quiz",       path: "/java/java-quiz/" },
          { label: "Python Quiz",     path: "/python/python-quiz/" },
          { label: "PHP Quiz",        path: "/php/php-quiz/" },
          { label: "DSA Quiz",        path: "/dsa/dsa-quiz/" },
          { label: "SQL Quiz",        path: "/sql/sql-quiz/" },
          { label: "HTML Quiz",       path: "/html/html-quiz/" },
          { label: "CSS Quiz",        path: "/css/css-quiz/" },
          { label: "JavaScript Quiz", path: "/javascript/javascript-quiz/" },
          { label: "React JS Quiz",   path: "/react/react-quiz/" },
          { label: "Node JS Quiz",    path: "/node/node-quiz/" },
          { label: "J2EE Quiz",       path: "/j2ee/j2ee-quiz/" },
          { label: "Django Quiz",     path: "/django/django-quiz/" },
          { label: "Kotlin Quiz",     path: "/kotlin/kotlin-quiz/" },
          { label: "Swift Quiz",      path: "/swift/swift-quiz/" },
          { label: "Rust Quiz",       path: "/rust/rust-quiz/" },
          { label: "Go Quiz",         path: "/go/go-quiz/" },
          { label: "Ruby Quiz",       path: "/ruby/ruby-quiz/" },
          { label: "MongoDB Quiz",    path: "/mongodb/mongodb-quiz/" },
        ],
      },
      // {
      //   title: "Projects",
      //   links: [
      //     { label: "C Projects",          path: "/c/c-projects/" },
      //     { label: "C++ Projects",        path: "/cpp/cpp-projects/" },
      //     { label: "Java Projects",       path: "/java/java-projects/" },
      //     { label: "Python Projects",     path: "/python/python-projects/" },
      //     { label: "PHP Projects",        path: "/php/php-projects/" },
      //     { label: "DSA Projects",        path: "/dsa/dsa-projects/" },
      //     { label: "SQL Projects",        path: "/sql/sql-projects/" },
      //     { label: "HTML Projects",       path: "/html/html-projects/" },
      //     { label: "CSS Projects",        path: "/css/css-projects/" },
      //     { label: "JavaScript Projects", path: "/javascript/javascript-projects/" },
      //     { label: "React JS Projects",   path: "/react/react-projects/" },
      //     { label: "Node JS Projects",    path: "/node/node-projects/" },
      //     { label: "J2EE Projects",       path: "/j2ee/j2ee-projects/" },
      //     { label: "Django Projects",     path: "/django/django-projects/" },
      //     { label: "Kotlin Projects",     path: "/kotlin/kotlin-projects/" },
      //     { label: "Swift Projects",      path: "/swift/swift-projects/" },
      //     { label: "Rust Projects",       path: "/rust/rust-projects/" },
      //     { label: "Go Projects",         path: "/go/go-projects/" },
      //     { label: "Ruby Projects",       path: "/ruby/ruby-projects/" },
      //     { label: "MongoDB Projects",    path: "/mongodb/mongodb-projects/" },
      //   ],
      // },

    ],
  },
  {
    label: "Tools",
    sections: [
      {
        title: "Compilers",
        links: [
          { label: "C Compiler",          path: "/components/Compiler/C/" },
          { label: "C++ Compiler",        path: "/components/Compiler/Cpp/" },
          { label: "Java Compiler",       path: "/components/Compiler/Java/" },
          { label: "Python Compiler",     path: "/components/Compiler/Python/" },
          { label: "PHP Compiler",        path: "/components/Compiler/Php/" },
          { label: "SQL Compiler",        path: "/components/Compiler/Sql/" },
          { label: "HTML Editor",         path: "/components/Compiler/Html/" },
          { label: "CSS Editor",          path: "/components/Compiler/Css/" },
          { label: "JavaScript Compiler", path: "/components/Compiler/Javascript/" },
          { label: "React JS Compiler",   path: "/components/Compiler/React/" },
          { label: "Node JS Compiler",    path: "/components/Compiler/Node/" },
          { label: "Kotlin Compiler",     path: "/components/Compiler/Kotlin/" },
          { label: "Swift Compiler",      path: "/components/Compiler/Swift/" },
          { label: "Rust Compiler",       path: "/components/Compiler/Rust/" },
          { label: "Go Compiler",         path: "/components/Compiler/Go/" },
          { label: "Ruby Compiler",       path: "/components/Compiler/Ruby/" },
        ],
      },
    ],
  },
];



// ✅ Hover effects (sirf mouse/pointer devices par; touch par sticky hover nahi hoga)
const HOVER_CSS = `
@media (hover: hover) {
  .navbar .brand,
  .navbar .link,
  .navbar .ddBtn,
  .navbar .btnSolid,
  .navbar .ddClose,
  .navbar .ddGrid a,
  .mMenu a,
  .mMenu summary {
    transition: transform .2s ease, background-color .2s ease, box-shadow .2s ease, opacity .2s ease;
  }

  /* top bar */
  .navbar .brand:hover { transform: scale(1.04); }
  .navbar .btnSolid:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0,0,0,0.25); }
  .navbar .btnSolid:active { transform: translateY(0); }

  /* nav links bar */
  .navbar .navlinks .link:hover { transform: translateY(-2px); background-color: color-mix(in srgb, currentColor 12%, transparent); }

  /* drawer buttons */
  .navbar .ddBtn:hover { transform: translateY(-1px); background-color: color-mix(in srgb, currentColor 12%, transparent); }
  .navbar .ddBtn:hover .ddArrow { transform: translateY(2px); }
  .navbar .ddClose:hover { transform: rotate(90deg) scale(1.1); }

  /* dropdown panel links */
  .navbar .ddGrid a:hover {
    transform: translateY(-3px);
    background-color: color-mix(in srgb, currentColor 10%, transparent);
    box-shadow: 0 8px 20px rgba(0,0,0,0.18);
  }

  /* mobile menu */
  .mMenu a:hover,
  .mMenu summary:hover { background-color: color-mix(in srgb, currentColor 10%, transparent); }
  .mMenu a:hover { transform: translateX(6px); }
}
.navbar .ddBtn:focus-visible,
.navbar .link:focus-visible,
.navbar .ddGrid a:focus-visible,
.mMenu a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
`;

// Neeche ka hissa chhedna nahi hai (menuData ko menu ke format me badalta hai)
const dropdowns = menuData.map((m) => ({ label: m.label, groups: m.sections }));

const handleAuthClick = () => {
  alert("🚀 Login feature is coming soon. Stay tuned!");
};

// ✅ Mobile menu: CSS par depend nahi karta, sab styles yahin inline hain
const MobileMenu = ({
  top,
  onNavigate,
  menuRef,
}: {
  top: number;
  onNavigate: () => void;
  menuRef: React.Ref<HTMLDivElement>;
}) => (
  <div
    ref={menuRef}
    className="mMenu"
    style={{
      position: "fixed", left: 0, right: 0, top,
      maxHeight: `calc(100vh - ${top}px)`,
      zIndex: 9999, overflowY: "auto",
      boxShadow: "2px 12px 24px rgba(0,0,0,0.18)",
    }}
  >
    {dropdowns.map((d) => (
      <details key={d.label} style={{ borderBottom: "2px solid #0c0b0b"}}>
        <summary style={{ padding: "14px 16px", fontWeight: 600, cursor: "pointer", }}>
          {d.label}
        </summary>
        {d.groups.map((g) => (
          <details key={g.title}>
            <summary style={{ padding: "10px 16px 10px 28px", fontWeight: "bold", cursor: "pointer", opacity: 0.85, }}>
              {g.title}
            </summary>
            {g.links.map((l) => (
              <Link
                key={l.path}
                href={l.path}
                onClick={onNavigate}
                style={{ display: "block", padding: "10px 16px 10px 44px", textDecoration: "none", fontWeight: "bold", }}
              >
                {l.label}
              </Link>
            ))}
          </details>
        ))}
      </details>
    ))}
  </div>
);

interface NavProps {
  onSidebarToggle: () => void;
  sidebarOpen: boolean;
}

const Navbar = ({ onSidebarToggle, sidebarOpen }: NavProps) => {
  const pathname = usePathname();
  const [active, setActive] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const pointerType = useRef<string>("mouse");

  const menuRef = useRef<HTMLDivElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  // ✅ Hamburger menu khula ho aur menu/hamburger ke bahar kuch bhi dabe -> band
  useEffect(() => {
    if (!sidebarOpen) return;
    const onOutside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || hamburgerRef.current?.contains(t)) return;
      onSidebarToggle();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSidebarToggle();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen, onSidebarToggle]);

  // Portal ke liye (sirf browser me)
  const [mounted, setMounted] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  useEffect(() => setMounted(true), []);

  // Mobile menu ko navbar ke bilkul niche rakhne ke liye
  useEffect(() => {
    if (!sidebarOpen) return;
    const update = () => {
      if (navRef.current) setMenuTop(navRef.current.getBoundingClientRect().bottom);
    };
    update();
    window.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sidebarOpen]);

  // Page badalne par dropdown band
  useEffect(() => {
    setActive(null);
  }, [pathname]);

  // Bahar click/tap ya Esc dabane par band
  useEffect(() => {
    const onOutside = (e: Event) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActive(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const renderDrawerButtons = (variant: "ddDesktop" | "ddMobile") => (
    <div className={`ddGroup ${variant}`}>
      {dropdowns.map((d, i) => (
        <button
          key={d.label}
          type="button"
          className={`ddBtn ${active === i ? "ddOn" : ""}`}
          aria-expanded={active === i}
          aria-haspopup="true"
          onPointerDown={(e) => { pointerType.current = e.pointerType; }}
          onPointerEnter={(e) => {
            pointerType.current = e.pointerType;
            if (e.pointerType === "mouse") setActive(i); // cursor aate hi khule
          }}
          onClick={() =>
            // mouse: hover se khul chuka hota hai; touch: tap se toggle
            setActive((prev) => (prev === i && pointerType.current !== "mouse" ? null : i))
          }
        >
          {d.label}
          <span className={`ddArrow ${active === i ? "ddArrowUp" : ""}`} aria-hidden="true">▾</span>
        </button>
      ))}
    </div>
  );

  return (
    <nav
      className="navbar"
      ref={navRef}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setActive(null); // cursor hatne par band
      }}
    >

      <style>{HOVER_CSS}</style>

      {/* TOP BAR */}
      <div className="topbar">

        <button
          ref={hamburgerRef}
          className="hamburger"
          onClick={onSidebarToggle}
          aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={sidebarOpen}
        >
          <span
            className="hLine"
            style={sidebarOpen ? { transform: "rotate(45deg) translate(5px, 5px)" } : {}}
          />
          <span
            className="hLine"
            style={sidebarOpen ? { opacity: 0 } : {}}
          />
          <span
            className="hLine"
            style={sidebarOpen ? { transform: "rotate(-45deg) translate(5px, -5px)" } : {}}
          />
        </button>

        <Link href="/" className="brand">Ashi-Coder</Link>

        {/* ✅ NEW: brand aur Sign In ke beech 3 drawer buttons (desktop) */}
        {renderDrawerButtons("ddDesktop")}

        <div className="topbarRight">
          <button onClick={handleAuthClick} className="btn btnSolid">Sign In</button>
          <button onClick={handleAuthClick} className="btn btnSolid">Sign Up</button>
        </div>

      </div>

      {/* NAV LINKS BAR */}
      <div className="navlinks">
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.path}
            className={`link ${pathname === item.path ? "active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {/* ✅ NEW: panels navbar ke bilkul niche (anchor zero-height hai, isliye navbar ki CSS se fark nahi padta) */}
      <div className="ddAnchor">
      {active !== null && (
        <div className="ddPanel" role="region" aria-label={dropdowns[active].label}>
          <button
            type="button"
            className="ddClose"
            aria-label="Close"
            onClick={() => setActive(null)}
          >
            ✕
          </button>
          <div className="ddGroups">
            {dropdowns[active].groups.map((g) => (
              <div key={g.title}>
                <h3 className="ddTitle">{g.title}</h3>
                <div className="ddGrid">
                  {g.links.map((l) => (
                    <Link key={l.path} href={l.path} onClick={() => setActive(null)}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      </div>

      {/* ✅ NEW: hamburger dabane par mobile menu (document.body par draw hota hai) */}
      {mounted &&
        sidebarOpen &&
        createPortal(
          <MobileMenu top={menuTop} menuRef={menuRef} onNavigate={() => onSidebarToggle()} />,
          document.body
        )}

    </nav>
  );
};

export default Navbar;