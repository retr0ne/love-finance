const SLIDE_WIDTH_PX = 360;
const SLIDE_HEIGHT_PX = 640;
const PDF_WIDTH_MM = 108;
const PDF_HEIGHT_MM = 192;

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function waitForAssets(rootElement) {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignora errores de fuentes externas
    }
  }

  const images = Array.from(rootElement.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete && img.naturalHeight > 0) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 1500);
        })
    )
  );
}

/**
 * Monta un clon limpio de tamaño exacto 360x640 fuera de pantalla (position: fixed; left: -9999px)
 * sin transformaciones, recortes ni animaciones para captura fiel con html2canvas-pro.
 */
function createOffscreenStage(elements) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, {
    position: 'fixed',
    left: '-9999px',
    top: '0px',
    width: `${SLIDE_WIDTH_PX}px`,
    pointerEvents: 'none',
    zIndex: '-1',
    opacity: '1',
    background: 'transparent',
  });

  const clonedSlides = elements.map((sourceEl) => {
    const wrapper = document.createElement('div');
    Object.assign(wrapper.style, {
      width: `${SLIDE_WIDTH_PX}px`,
      height: `${SLIDE_HEIGHT_PX}px`,
      overflow: 'hidden',
      position: 'relative',
      transform: 'none',
      animation: 'none',
      transition: 'none',
    });

    const clone = sourceEl.cloneNode(true);
    Object.assign(clone.style, {
      width: `${SLIDE_WIDTH_PX}px`,
      height: `${SLIDE_HEIGHT_PX}px`,
      maxWidth: `${SLIDE_WIDTH_PX}px`,
      maxHeight: `${SLIDE_HEIGHT_PX}px`,
      transform: 'none',
      animation: 'none',
      transition: 'none',
      margin: '0',
    });

    // Desactiva animaciones y transiciones CSS en todos los nodos internos del clon
    const descendants = clone.querySelectorAll('*');
    for (const node of descendants) {
      if (node instanceof HTMLElement) {
        node.style.animation = 'none';
        node.style.transition = 'none';
      }
    }

    wrapper.appendChild(clone);
    host.appendChild(wrapper);
    return clone;
  });

  document.body.appendChild(host);

  return {
    clonedSlides,
    cleanup() {
      if (host.parentNode) {
        host.parentNode.removeChild(host);
      }
    },
  };
}

async function captureSlideCanvas(html2canvas, slideNode) {
  await waitForAssets(slideNode);
  return html2canvas(slideNode, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: null,
    width: SLIDE_WIDTH_PX,
    height: SLIDE_HEIGHT_PX,
    windowWidth: SLIDE_WIDTH_PX,
    windowHeight: SLIDE_HEIGHT_PX,
    logging: false,
  });
}

/**
 * Captura las 7 diapositivas en un contenedor oculto a tamaño fijo 360x640 y genera
 * un PDF multipágina estilizado en formato vertical 9:16 (108mm x 192mm).
 *
 * @param {Array<HTMLElement> | { current: Array<HTMLElement> }} slideRefs
 * @param {string} filename
 */
export async function exportWrappedToPDF(
  slideRefs,
  filename = 'Hogar_Wrapped.pdf'
) {
  const rawList = Array.isArray(slideRefs)
    ? slideRefs
    : slideRefs?.current || [];
  const validSlides = rawList.filter(Boolean);

  if (validSlides.length === 0) {
    throw new Error('No se encontraron diapositivas para exportar.');
  }

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);

  const stage = createOffscreenStage(validSlides);

  try {
    // Permite un frame de layout para que el DOM fuera de pantalla calcule estilos y SVGs
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [PDF_WIDTH_MM, PDF_HEIGHT_MM],
      compress: true,
    });

    for (let i = 0; i < stage.clonedSlides.length; i += 1) {
      if (i > 0) {
        pdf.addPage([PDF_WIDTH_MM, PDF_HEIGHT_MM], 'portrait');
      }

      const canvas = await captureSlideCanvas(
        html2canvas,
        stage.clonedSlides[i]
      );
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(
        imgData,
        'PNG',
        0,
        0,
        PDF_WIDTH_MM,
        PDF_HEIGHT_MM,
        undefined,
        'FAST'
      );
    }

    const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    pdf.save(safeName);
  } finally {
    stage.cleanup();
  }
}

/**
 * Exporta una única diapositiva Wrapped en formato PNG de alta resolución (720x1280)
 * lista para compartir en WhatsApp o redes sociales.
 *
 * @param {HTMLElement} slideElement
 * @param {string} filename
 */
export async function exportSingleSlideToPNG(
  slideElement,
  filename = 'Hogar_Wrapped_Slide.png'
) {
  if (!slideElement) {
    throw new Error('No se encontró la tarjeta para exportar.');
  }

  const { default: html2canvas } = await import('html2canvas-pro');
  const stage = createOffscreenStage([slideElement]);

  try {
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));

    const canvas = await captureSlideCanvas(html2canvas, stage.clonedSlides[0]);
    const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('No se pudo codificar la imagen PNG.'));
      }, 'image/png');
    });

    triggerBlobDownload(blob, safeName);
  } finally {
    stage.cleanup();
  }
}
