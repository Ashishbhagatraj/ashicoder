import Link from "next/link"

export const dsaTopicsData = [
  {
    heading: "DSA Tutorials",
    collapsible: true,
    topics: [
      { label: "DSA Home",              path: "/dsa/dsa-home/" },
      // { label: "DSA Intro",             path: "/dsa/dsa-intro/" },
      // { label: "DSA Roadmap",           path: "/dsa/dsa-roadmap/" },
      // { label: "DSA Time Complexity",   path: "/dsa/dsa-time-complexity/" },
      // { label: "DSA Space Complexity",  path: "/dsa/dsa-space-complexity/" },
      // { label: "DSA Big O Notation",    path: "/dsa/dsa-big-o-notation/" },
      // { label: "DSA Recursion",         path: "/dsa/dsa-recursion/" },
      // { label: "DSA Bit Manipulation",  path: "/dsa/dsa-bit-manipulation/" },
    ],
  },
  // {
  //   heading: "DSA Arrays & Strings",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Arrays",            path: "/dsa/dsa-arrays/" },
  //     { label: "DSA 2D Arrays",         path: "/dsa/dsa-2d-arrays/" },
  //     { label: "DSA Strings",           path: "/dsa/dsa-strings/" },
  //     { label: "DSA Two Pointers",      path: "/dsa/dsa-two-pointers/" },
  //     { label: "DSA Sliding Window",    path: "/dsa/dsa-sliding-window/" },
  //     { label: "DSA Prefix Sum",        path: "/dsa/dsa-prefix-sum/" },
  //     { label: "DSA Kadane's Algorithm", path: "/dsa/dsa-kadanes-algorithm/" },
  //   ],
  // },
  // {
  //   heading: "DSA Linked List",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Singly Linked List",   path: "/dsa/dsa-singly-linked-list/" },
  //     { label: "DSA Doubly Linked List",   path: "/dsa/dsa-doubly-linked-list/" },
  //     { label: "DSA Circular Linked List", path: "/dsa/dsa-circular-linked-list/" },
  //     { label: "DSA Reverse Linked List",  path: "/dsa/dsa-reverse-linked-list/" },
  //     { label: "DSA Cycle Detection",      path: "/dsa/dsa-cycle-detection/" },
  //   ],
  // },
  // {
  //   heading: "DSA Stack & Queue",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Stack",             path: "/dsa/dsa-stack/" },
  //     { label: "DSA Queue",             path: "/dsa/dsa-queue/" },
  //     { label: "DSA Circular Queue",    path: "/dsa/dsa-circular-queue/" },
  //     { label: "DSA Deque",             path: "/dsa/dsa-deque/" },
  //     { label: "DSA Priority Queue",    path: "/dsa/dsa-priority-queue/" },
  //     { label: "DSA Monotonic Stack",   path: "/dsa/dsa-monotonic-stack/" },
  //   ],
  // },
  // {
  //   heading: "DSA Hashing",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Hash Table",        path: "/dsa/dsa-hash-table/" },
  //     { label: "DSA Hash Map",          path: "/dsa/dsa-hash-map/" },
  //     { label: "DSA Hash Set",          path: "/dsa/dsa-hash-set/" },
  //     { label: "DSA Collision Handling", path: "/dsa/dsa-collision-handling/" },
  //   ],
  // },
  // {
  //   heading: "DSA Trees",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Tree Intro",        path: "/dsa/dsa-tree-intro/" },
  //     { label: "DSA Binary Tree",       path: "/dsa/dsa-binary-tree/" },
  //     { label: "DSA Tree Traversals",   path: "/dsa/dsa-tree-traversals/" },
  //     { label: "DSA Binary Search Tree", path: "/dsa/dsa-binary-search-tree/" },
  //     { label: "DSA AVL Tree",          path: "/dsa/dsa-avl-tree/" },
  //     { label: "DSA Heap",              path: "/dsa/dsa-heap/" },
  //     { label: "DSA Trie",              path: "/dsa/dsa-trie/" },
  //     { label: "DSA Segment Tree",      path: "/dsa/dsa-segment-tree/" },
  //     { label: "DSA Fenwick Tree",      path: "/dsa/dsa-fenwick-tree/" },
  //   ],
  // },
  // {
  //   heading: "DSA Graphs",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Graph Intro",         path: "/dsa/dsa-graph-intro/" },
  //     { label: "DSA Graph Representation", path: "/dsa/dsa-graph-representation/" },
  //     { label: "DSA BFS",                 path: "/dsa/dsa-bfs/" },
  //     { label: "DSA DFS",                 path: "/dsa/dsa-dfs/" },
  //     { label: "DSA Topological Sort",    path: "/dsa/dsa-topological-sort/" },
  //     { label: "DSA Dijkstra",            path: "/dsa/dsa-dijkstra/" },
  //     { label: "DSA Bellman-Ford",        path: "/dsa/dsa-bellman-ford/" },
  //     { label: "DSA Floyd-Warshall",      path: "/dsa/dsa-floyd-warshall/" },
  //     { label: "DSA Prim's Algorithm",    path: "/dsa/dsa-prims-algorithm/" },
  //     { label: "DSA Kruskal's Algorithm", path: "/dsa/dsa-kruskals-algorithm/" },
  //     { label: "DSA Union Find",          path: "/dsa/dsa-union-find/" },
  //   ],
  // },
  // {
  //   heading: "DSA Searching",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Linear Search",     path: "/dsa/dsa-linear-search/" },
  //     { label: "DSA Binary Search",     path: "/dsa/dsa-binary-search/" },
  //     { label: "DSA Binary Search on Answer", path: "/dsa/dsa-binary-search-on-answer/" },
  //   ],
  // },
  // {
  //   heading: "DSA Sorting",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Bubble Sort",       path: "/dsa/dsa-bubble-sort/" },
  //     { label: "DSA Selection Sort",    path: "/dsa/dsa-selection-sort/" },
  //     { label: "DSA Insertion Sort",    path: "/dsa/dsa-insertion-sort/" },
  //     { label: "DSA Merge Sort",        path: "/dsa/dsa-merge-sort/" },
  //     { label: "DSA Quick Sort",        path: "/dsa/dsa-quick-sort/" },
  //     { label: "DSA Heap Sort",         path: "/dsa/dsa-heap-sort/" },
  //     { label: "DSA Counting Sort",     path: "/dsa/dsa-counting-sort/" },
  //     { label: "DSA Radix Sort",        path: "/dsa/dsa-radix-sort/" },
  //   ],
  // },
  // {
  //   heading: "DSA Algorithm Techniques",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Greedy",            path: "/dsa/dsa-greedy/" },
  //     { label: "DSA Divide and Conquer", path: "/dsa/dsa-divide-and-conquer/" },
  //     { label: "DSA Backtracking",      path: "/dsa/dsa-backtracking/" },
  //     { label: "DSA Dynamic Programming", path: "/dsa/dsa-dynamic-programming/" },
  //     { label: "DSA Memoization",       path: "/dsa/dsa-memoization/" },
  //     { label: "DSA Tabulation",        path: "/dsa/dsa-tabulation/" },
  //   ],
  // },
  // {
  //   heading: "DSA Practice",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Number System",     path: "/dsa/dsa-number-system/" },
  //     // { label: "DSA Patterns", path: "/dsa/dsa-patterns/" },
  //     { label: "DSA Practice Problems", path: "/dsa/dsa-practice-problems/" },
  //   ],
  // },
  // {
  //   heading: "DSA MCQ",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA MCQ", path: "/dsa/dsa-mcq/" },
  //   ],
  // },
  // {
  //   heading: "DSA Interview Question",
  //   collapsible: true,
  //   topics: [
  //     { label: "DSA Interview", path: "/dsa/dsa-interview/" },
  //   ],
  // },
];

const Dsatopics = () => {
  return (
    <div>
      {dsaTopicsData.map((section) => (
        <div key={section.heading}>
          <h1>{section.heading}</h1>
          {section.topics.map((topic) => (
            <Link href={topic.path} key={topic.path}>
              <h3>{topic.label}</h3>
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
};

export default Dsatopics;