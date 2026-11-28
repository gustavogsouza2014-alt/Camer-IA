// Monta a Glass Icon (Originkit) no site estático (site/index.html).
// Gera site/glass.js com:  bun build vendor/originkit/mount.tsx --outfile site/glass.js --minify
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import LiquidGlassCluster from "./GlassIcon"

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches

function fontFor(el: HTMLElement) {
    // "CAMER IA" cabe na largura do painel, até 120px
    return Math.round(Math.max(40, Math.min(120, el.clientWidth * 0.15)))
}

function Glass({ host }: { host: HTMLElement }) {
    const [fontSize, setFontSize] = useState(() => fontFor(host))
    useEffect(() => {
        const ro = new ResizeObserver(() => setFontSize(fontFor(host)))
        ro.observe(host)
        return () => ro.disconnect()
    }, [host])
    return (
        <LiquidGlassCluster
            style={{ width: "100%", height: "100%", touchAction: "auto" }}
            background="#000000"
            shape="Torus"
            depth={32}
            size={60}
            speed={reduce ? 0 : 100}
            direction="Clockwise"
            backdrop={{
                type: "Text",
                text: "CAMER IA",
                textColor: "#FFFFFF",
                font: {
                    fontFamily: '"Instrument Sans", system-ui, sans-serif',
                    fontWeight: 600,
                    fontSize: `${fontSize}px`,
                    lineHeight: 1.1,
                    letterSpacing: 0,
                },
            }}
            glass={{ tint: "#FFFFFF", chromatic: 79, frost: 50 }}
        />
    )
}

const host = document.getElementById("glass")
if (host) {
    // espera a fonte do site carregar, senão o texto sai na fonte padrão
    const start = () => createRoot(host).render(<Glass host={host} />)
    document.fonts.load('600 100px "Instrument Sans"').then(start, start)
}
