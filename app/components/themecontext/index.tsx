// "use client";

// import React, { createContext, useContext, useState, useEffect } from "react";

// // ─── Types ───────────────────────────────────────────────────────
// interface ThemeContextType {
//   darkMode: boolean;
//   toggleTheme: () => void;
// }

// // ─── Context ─────────────────────────────────────────────────────
// const ThemeContext = createContext<ThemeContextType>({
//   darkMode: false,
//   toggleTheme: () => {},
// });

// // ─── Provider ────────────────────────────────────────────────────
// export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  
//   const [darkMode, setDarkMode] = useState<boolean>(false);

//   // ✅ localStorage SSR fix — useEffect mein padhna safe hai
//   useEffect(() => {
//     const saved = localStorage.getItem("theme") === "dark";
//     setDarkMode(saved);
//     document.body.classList.toggle("dark", saved);
//   }, []);

//   const toggleTheme = () => {
//     setDarkMode(prev => {
//       const next = !prev;
//       localStorage.setItem("theme", next ? "dark" : "light");
//       document.body.classList.toggle("dark", next);
//       return next;
//     });
//   };

//   return (
//     <ThemeContext.Provider value={{ darkMode, toggleTheme }}>
//       {children}
//     </ThemeContext.Provider>
//   );
// };

// // ─── Hook ────────────────────────────────────────────────────────
// export const useTheme = (): ThemeContextType => useContext(ThemeContext);

"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

interface ThemeContextType {
  darkMode: boolean;
  toggleTheme: () => void;
}

const STORAGE_KEY = "site-theme-v2"; // nayi key: purani saved setting ignore hogi

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    try {
      setDarkMode(localStorage.getItem(STORAGE_KEY) === "dark");
    } catch {}
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ darkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => useContext(ThemeContext);