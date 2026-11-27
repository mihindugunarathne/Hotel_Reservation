/**
 * CSS zoom on <html> (components/utils/pageZoom.js) is included in
 * getBoundingClientRect(), then MUI writes style.top/left or a Popper
 * translate in those pixels and the browser zooms them again.
 * Zoom out pulls menus toward the center. Zoom in pushes them off screen.
 * Undo that extra scale inside Popover and Popper only.
 */
module.exports = function muiPageZoomLoader(source) {
  if (source.includes("function readPageCssZoom(")) {
    return source;
  }

  let next = source;

  next = next.replace(
    /(const|var) anchorRect = anchorElement\.getBoundingClientRect\(\);/g,
    "$1 anchorRect = unscalePageZoomRect(anchorElement.getBoundingClientRect());"
  );

  next = next.replace(
    /(const|var) heightThreshold = containerWindow\.innerHeight - marginThreshold;/g,
    "$1 pageZoom = readPageCssZoom();\n    $1 heightThreshold = containerWindow.innerHeight / pageZoom - marginThreshold;"
  );

  next = next.replace(
    /(const|var) widthThreshold = containerWindow\.innerWidth - marginThreshold;/g,
    "$1 widthThreshold = containerWindow.innerWidth / pageZoom - marginThreshold;"
  );

  if (next.includes("popperModifiers = [{")) {
    next = next.replace(
      /(let|var) popperModifiers = \[\{/,
      "$1 popperModifiers = [{ name: 'pageCssZoom', enabled: true, phase: 'beforeWrite', requires: ['computeStyles'], fn: function (args) { var zoom = readPageCssZoom(); if (!zoom || zoom === 1 || !args.state.styles || !args.state.styles.popper) return; var offsets = (args.state.modifiersData && args.state.modifiersData.popperOffsets) || {}; var x = offsets.x || 0; var y = offsets.y || 0; args.state.styles.popper.transform = 'translate(' + Math.round(x / zoom) + 'px, ' + Math.round(y / zoom) + 'px)'; } }, {"
    );
  }

  if (next === source) {
    return source;
  }

  return next + "\n" + HELPERS;
};

const HELPERS = `
function readPageCssZoom() {
  if (typeof document === "undefined") return 1;
  var root = document.documentElement;
  var declared = root.currentCSSZoom || Number.parseFloat(root.style.zoom) || 1;
  if (!(declared > 0)) return 1;
  if (declared === 1) return 1;
  if (readPageCssZoom.declared === declared) return readPageCssZoom.value;
  if (!document.body) return declared;
  var probe = document.createElement("div");
  probe.style.cssText = "position:absolute;left:0;top:-100px;width:100px;height:1px;pointer-events:none;visibility:hidden;";
  document.body.appendChild(probe);
  var layoutWidth = probe.offsetWidth || 100;
  var ratio = probe.getBoundingClientRect().width / layoutWidth;
  probe.remove();
  var value = Math.abs(ratio - declared) < 0.08 ? declared : 1;
  readPageCssZoom.declared = declared;
  readPageCssZoom.value = value;
  return value;
}
function unscalePageZoomRect(rect) {
  var zoom = readPageCssZoom();
  if (!zoom || zoom === 1) return rect;
  return new DOMRect(rect.x / zoom, rect.y / zoom, rect.width / zoom, rect.height / zoom);
}
`;
