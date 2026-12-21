"use client";
/* 估小泰（嚮導）：每個遊戲畫面都在。點他或喇叭再聽一次題目；說話時會跟著動，答對答錯會換表情、跳一下。 */
import { useEffect, useRef, useState } from "react";
import { SpeakerHigh } from "@phosphor-icons/react";
import { replay } from "@/lib/ui/fx";
import { faceUrl, onOwl, replayPrompt, useTalking } from "@/lib/kids/voice";

/* 收到 owl()／owlJump() 時換臉、跳一下 */
export function useOwlFace(initial: string) {
  const [face, setFace] = useState(initial);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => onOwl((e) => {
    if (e.face) setFace(e.face);
    replay(img.current, "kd-jump");
  }), []);
  return [face, img] as const;
}

export function Guide({ face: initial = "normal", className = "" }: { face?: string; className?: string }) {
  const [face, img] = useOwlFace(initial);
  const talking = useTalking();
  return (
    <div className={`kd-guide ${talking ? "talking" : ""} ${className}`}>
      <button type="button" className="kd-guide-owl" onClick={replayPrompt} aria-label="估小泰：再說一次">
        <span className="kd-guide-talk">
          <img ref={img} src={faceUrl(face)} alt="估小泰" draggable={false} />
        </span>
      </button>
      <button type="button" className="kd-say" onClick={replayPrompt} aria-label="再聽一次">
        <SpeakerHigh weight="fill" />
      </button>
    </div>
  );
}
