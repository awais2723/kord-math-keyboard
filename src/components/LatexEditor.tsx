import { useEffect, useRef, useState } from "react";
import MathInput from "react-math-keyboard";

// --- Types & Interfaces ---
declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
  }
}

// (Keeping your existing MathField interfaces as they were correct)
interface MathFieldConfig {
  typingAsteriskWritesTimesSymbol?: boolean;
  spaceBehavesLikeTab?: boolean;
  leftRightIntoCmdGoes?: "up" | "down";
  restrictMismatchedBrackets?: boolean;
  sumStartsWithNEquals?: boolean;
  supSubsRequireOperand?: boolean;
  charsThatBreakOutOfSupSub?: string;
  autoSubscriptNumerals?: boolean;
  autoCommands?: string;
  autoOperatorNames?: string;
  substituteTextarea?: () => void;
  handlers?: {
    deleteOutOf?: (direction: Direction, mathField: MathField) => void;
    moveOutOf?: (direction: Direction, mathField: MathField) => void;
    selectOutOf?: (direction: Direction, mathField: MathField) => void;
    downOutOf?: (mathField: MathField) => void;
    upOutOf?: (mathField: MathField) => void;
    edit?: (mathField: MathField) => void;
    enter?: (mathField: MathField) => void;
  };
  maxDepth?: number;
}
declare enum Direction {
  R = 0,
  L = 1,
}
interface MathField {
  revert(): void;
  reflow(): void;
  el(): HTMLElement;
  latex(): string;
  latex(latexString: string): void;
  text(): string;
  focus(): void;
  blur(): void;
  write(latex: string): void;
  cmd(latexString: string): void;
  select(): void;
  clearSelection(): void;
  moveToLeftEnd(): void;
  moveToRightEnd(): void;
  keystroke(keys: string): void;
  typedText(text: string): void;
  config(newConfig: MathFieldConfig): void;
  id: number;
}

const LatexEditor = () => {
  const firstMathfieldRef = useRef<MathField>();
  const [value1, setValue1] = useState<string>("");

  // 1. Logic to clear the field (triggered by RN or locally)
  const clear = () => {
    if (firstMathfieldRef.current) {
      firstMathfieldRef.current.latex("");
      setValue1("");
      firstMathfieldRef.current.focus();
    }
  };

  // 2. Logic to set initial/programmatic LaTeX
  const setInitialLatex = (initialLatex: string) => {
    if (firstMathfieldRef.current) {
      firstMathfieldRef.current.latex(initialLatex);
      setValue1(initialLatex);
    }
  };

  // 3. Focus on mount
  useEffect(() => {
    if (firstMathfieldRef.current) {
      firstMathfieldRef.current.focus();
    }
  }, []);

  // 4. Send updates TO React Native
  useEffect(() => {
    if (window.ReactNativeWebView) {
      // We send the plain string back to the app
      window.ReactNativeWebView.postMessage(value1);
    }
  }, [value1]);

  // 5. Receive commands FROM React Native
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        // --- CRITICAL FIX START ---
        // React Native sends strings. We must parse them.
        // We check typeof just in case it's running in a normal browser debug session
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        const { type, value } = data;
        // --- CRITICAL FIX END ---

        if (type === "setLatex") {
          setInitialLatex(value);
        } else if (type === "clearLatex") {
          clear();
        }
      } catch (error) {
        console.error("Failed to parse message from React Native:", error);
      }
    };

    // Note: On some Android WebViews, 'document' listener is safer,
    // but window usually works for standard React Native WebView.
    window.addEventListener("message", handleMessage);
    document.addEventListener("message", handleMessage as any); // Android fallback

    return () => {
      window.removeEventListener("message", handleMessage);
      document.removeEventListener("message", handleMessage as any);
    };
  }, []);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
      }}>
      <MathInput
        initialLatex=""
        setValue={setValue1}
        setMathfieldRef={(mathfield: MathField) =>
          (firstMathfieldRef.current = mathfield)
        }
        lang="en"
      />
      {/* Removed the <button>Clear</button>. 
         The React Native app controls the "Clear" action via the prop/message 
         to keep the UI native and clean.
      */}
    </div>
  );
};

export default LatexEditor;
