/** The folders the tree fixtures show. */
export const FILES = [
  {
    id: "documents",
    label: "Documents",
    children: [
      {
        id: "reports",
        label: "Reports",
        children: [
          { id: "q1", label: "Q1" },
          { id: "q2", label: "Q2" },
        ],
      },
      { id: "invoices", label: "Invoices" },
    ],
  },
  { id: "downloads", label: "Downloads", children: [{ id: "setup", label: "Setup" }] },
  { id: "drafts", label: "Drafts", disabled: true },
  { id: "music", label: "Music" },
];

export const ARCHIVE = [
  { id: "archive", label: "Archive", hasChildren: true },
  { id: "music", label: "Music" },
];
