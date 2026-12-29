import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { buildStudioHtml } from '@/kaos/studioHtml';
import type { KaosStudioHandle, KaosStudioProps, StudioCommand, StudioToHost } from '@/types/studio';

// Studio Sablon untuk web: halaman HTML mandiri yang sama disematkan di <iframe srcDoc>.
const KaosStudio = forwardRef<KaosStudioHandle, KaosStudioProps>(function KaosStudio(
  { initialColor, onMessage },
  ref,
) {
  const html = useMemo(() => buildStudioHtml(initialColor), [initialColor]);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const send = useCallback((cmd: StudioCommand) => {
    frameRef.current?.contentWindow?.postMessage(cmd, '*');
  }, []);

  useImperativeHandle(ref, () => ({ send }), [send]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (frameRef.current && event.source !== frameRef.current.contentWindow) return;
      const data = event.data as StudioToHost | null;
      if (data && typeof data === 'object' && typeof (data as { type?: unknown }).type === 'string') {
        onMessageRef.current(data);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  return (
    <iframe
      ref={frameRef}
      srcDoc={html}
      title="Studio Sablon"
      onLoad={() => send({ cmd: 'hello' })}
      style={{ width: '100%', height: '100%', border: 0, display: 'block', background: '#efece5' }}
    />
  );
});

export default KaosStudio;
