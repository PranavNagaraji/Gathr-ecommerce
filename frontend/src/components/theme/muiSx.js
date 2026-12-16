// Shared MUI `sx` helpers so MUI fields and buttons match the Tailwind tokens.
// No margin/size changes on hover (avoids layout shift).

export const textFieldSx = {
  "& .MuiInputBase-root": {
    fontFamily: "inherit",
    color: "var(--foreground)",
    backgroundColor: "var(--card)",
    borderRadius: "10px",
  },
  "& .MuiInputLabel-root": { fontFamily: "inherit", color: "var(--muted-foreground)" },
  "& .MuiInputLabel-root.Mui-focused": { color: "var(--primary)" },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "var(--input)" },
  "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": {
    borderColor: "color-mix(in oklab, var(--foreground) 40%, var(--input))",
  },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--primary)",
    borderWidth: "1px",
    boxShadow: "0 0 0 3px color-mix(in oklab, var(--primary) 22%, transparent)",
  },
  "& .MuiOutlinedInput-root.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: "var(--destructive)" },
  "& .MuiFormHelperText-root": { fontFamily: "inherit", color: "var(--muted-foreground)" },
  "& .MuiFormHelperText-root.Mui-error": { color: "var(--destructive)" },
  // Read-only fields stay legible: muted text, visible label and a dashed outline instead of MUI's faint defaults
  "& .MuiInputBase-input.Mui-disabled": { WebkitTextFillColor: "var(--muted-foreground)" },
  "& .MuiInputBase-root.Mui-disabled": { backgroundColor: "var(--muted)" },
  "& .MuiInputLabel-root.Mui-disabled": { color: "var(--muted-foreground)" },
  "& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--border)",
    borderStyle: "dashed",
  },
};

const buttonBase = {
  fontFamily: "inherit",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "10px",
  boxShadow: "var(--elev-1)",
  transition: "background-color 150ms cubic-bezier(0.2,0,0,1), box-shadow 150ms cubic-bezier(0.2,0,0,1), transform 150ms cubic-bezier(0.2,0,0,1)",
  "&:active": { transform: "scale(0.98)" },
  "&.Mui-disabled": {
    backgroundColor: "var(--muted)",
    color: "var(--disabled-foreground)",
    boxShadow: "none",
  },
};

export const primaryButtonSx = {
  ...buttonBase,
  backgroundColor: "var(--primary)",
  color: "var(--primary-foreground)",
  "&:hover": {
    backgroundColor: "var(--primary-hover)",
    boxShadow: "var(--elev-2)",
  },
};

export const secondaryButtonSx = {
  ...buttonBase,
  backgroundColor: "var(--secondary)",
  color: "var(--secondary-foreground)",
  boxShadow: "none",
  "&:hover": {
    backgroundColor: "var(--accent)",
    color: "var(--accent-foreground)",
    boxShadow: "none",
  },
};
