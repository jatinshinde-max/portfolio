  // v3.3 Worlds media (qa/v33/media.md).
  //  smooth:   25 fps. Three RIFE 4.6 frames between each rendered frame; every rendered
  //            frame is kept unchanged and the duration is the same. Used by default only
  //            where frame-by-frame inspection found no visible damage (v3.3 report, §1).
  //  original: the 6.25 fps v3.2 media (R2 masters, v3.1 portrait crops).
  //  ?motion=smooth|original switches every world, for review only; it is not linked.
  //  If a smooth file fails to load, the world falls back to its R2 master.
  worlds: (() => {
    const SMOOTH = __SMOOTH__;
    const FILES = __FILES__;
    const q = new URLSearchParams(location.search).get('motion');
    const smooth = slug => !!FILES[slug] && (q === 'smooth' || (q !== 'original' && !!SMOOTH[slug]));
    const master = slug => `${CDN}/world-previews/${slug}-preview.mp4`;
    const v31 = slug => `https://cdn.jsdelivr.net/gh/jatinshinde-max/portfolio@6af3b14b5d03b78d5ada27678be5173ce4832543/assets/media/${slug}-portrait.mp4`;
    return {
      motion: slug => smooth(slug) ? 'smooth' : 'original',
      full: slug => smooth(slug) ? FILES[slug].full : master(slug),
      landscape: slug => smooth(slug) ? FILES[slug].landscape : master(slug),
      portrait: slug => smooth(slug) ? FILES[slug].portrait : v31(slug),
      master,
      poster: slug => `/assets/media/v32/${slug}-poster.webp`,
      posterPortrait: slug => `/assets/media/v32/${slug}-poster-portrait.webp`,
    };
  })(),
