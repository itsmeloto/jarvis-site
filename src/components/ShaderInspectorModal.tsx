import { useState } from "react";
import { Button, Modal, SegmentedControl } from "glisse";
import {
  BACKDROP_FRAGMENT_SHADER,
  CORE_FRAGMENT_SHADER,
  CORE_VERTEX_SHADER,
  PARTICLE_VERTEX_SHADER,
} from "../engine/config";
import { CopyIcon } from "./Icons";

type ShaderTab = "vertex" | "fragment" | "particles" | "aurora";

export interface ShaderInspectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCopied: (label: string) => void;
}

const SHADERS: Record<ShaderTab, { label: string; file: string; source: string }> = {
  vertex: {
    label: "Core Vert",
    file: "core.vert.glsl",
    source: CORE_VERTEX_SHADER.trim(),
  },
  fragment: {
    label: "Core Frag",
    file: "core.frag.glsl",
    source: CORE_FRAGMENT_SHADER.trim(),
  },
  particles: {
    label: "Nebula",
    file: "nebula.vert.glsl",
    source: PARTICLE_VERTEX_SHADER.trim(),
  },
  aurora: {
    label: "Aurora",
    file: "backdrop.frag.glsl",
    source: BACKDROP_FRAGMENT_SHADER.trim(),
  },
};

export function ShaderInspectorModal({ open, onOpenChange, onCopied }: ShaderInspectorModalProps) {
  const [tab, setTab] = useState<ShaderTab>("vertex");
  const [copying, setCopying] = useState(false);

  const current = SHADERS[tab];

  const handleCopy = async () => {
    setCopying(true);
    try {
      await navigator.clipboard?.writeText(current.source);
      onCopied(`Copied ${current.file}`);
    } catch {
      onCopied("Clipboard unavailable in this browser context");
    } finally {
      window.setTimeout(() => setCopying(false), 380);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="sm" className="shader-modal">
      <Modal.Header>
        <Modal.Title>GLSL Shader Inspector</Modal.Title>
        <Modal.Close />
      </Modal.Header>
      <Modal.Body>
        <div className="shader-modal-bar">
          <SegmentedControl
            aria-label="Shader program"
            items={(Object.keys(SHADERS) as ShaderTab[]).map((key) => ({
              value: key,
              label: SHADERS[key].label,
            }))}
            value={tab}
            onValueChange={(value) => setTab(value as ShaderTab)}
          />
          <span className="mono shader-file-tag">{current.file}</span>
        </div>
        <pre className="shader-code-block">
          <code>{current.source}</code>
        </pre>
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>Close</Modal.Close>
        <Button variant="filled" icon={<CopyIcon />} loading={copying} onClick={handleCopy}>
          Copy GLSL
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
