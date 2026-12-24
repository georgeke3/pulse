/* Plan · Basement gym v1. Broken out of Basement reset Dec 24, 2026.
   Informative-first: verdict, true-scale 8x8 hero, layout comparison, cost, stencil, questions, trigger. */
Kit.register({
  meta: {
    id: 'basement-gym', title: 'Basement gym', category: 'plan', version: 1, status: 'proposed', feedback: false,
    horizon: { kind: 'someday', value: 'Platform decision next' }, by: 'curator',
    gist: '8 x 8 ft platform, 3.5 ft wood, 2.25 ft rubber each side. 4.8 in margin to the wood. Matt builds, George stencils.',
    origin: 'Broken out of Basement reset, solidified in chat Dec 24, 2026: exact equipment, layouts, costs, stencil',
    theme: { '--bg': '#EDE8DC', '--card': '#F7F3E8', '--ink': '#23201A', '--mute': '#6A6252', '--line': '#D8CFBA', '--accent': '#B4452B', '--soft': '#E3D9C2', '--on': '#F7F3E8',
      '--serif': 'Fraunces, Georgia, serif', '--sans': '"DM Sans", system-ui, sans-serif' },
  },
  flavour: `
.it-basement-gym .nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.it-basement-gym .num{background:var(--soft);border-radius:12px;padding:10px 8px;text-align:center}
.it-basement-gym .num b{display:block;font:600 19px/1.1 Fraunces,serif;color:var(--accent)}
.it-basement-gym .num span{font-size:11px;line-height:1.3;color:var(--mute);display:block;margin-top:3px}
.it-basement-gym .hero{width:100%;height:auto;aspect-ratio:120/104;display:block;border-radius:14px;border:1px solid var(--line);background:#D9C7A5}
.it-basement-gym .tbl td.yes{color:#2F6B4F;font-weight:600}
.it-basement-gym .rank{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:4px 10px;padding:10px 0;border-top:1px solid var(--line);align-items:baseline}
.it-basement-gym .rank .n{font:600 18px Fraunces,serif;color:var(--accent)}
.it-basement-gym .rank .t{font:600 14.5px/1.3 Fraunces,serif}
.it-basement-gym .rank .d{grid-column:2/4;font-size:13px;line-height:1.45;color:var(--mute)}
.it-basement-gym .rank .p{font:600 13px ui-monospace,Menlo,monospace;text-align:right;white-space:nowrap}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const num = (b, s) => h('div', { class: 'num' }, h('b', {}, b), h('span', {}, s));
    const rank = (n, t, p, d) => h('div', { class: 'rank' }, h('div', { class: 'n' }, n), h('div', { class: 't' }, t), h('div', { class: 'p' }, p), h('div', { class: 'd' }, d));
    const rect = (x, y, w, ht, fill, extra) => h('rect', Object.assign({ x, y, width: w, height: ht, fill }, extra || {}));
    const txt = (x, y, s, fill, size, anchor) => h('text', { x, y, fill: fill || '#23201A', 'font-size': size || 4.2, 'font-family': 'DM Sans, sans-serif', 'font-weight': 600, 'text-anchor': anchor || 'middle' }, s);
    /* True scale, units are inches. x: -60..60 from centreline, y: 0..104 from back wall.
       Platform 8 x 8 ft at x -48..48, y 4..100. Wood 3.5 ft centred, rubber 2.25 ft each side.
       Rack 49 x 56 in, back y 8, leg front y 64. Bar y 79, plate stack 25.8-31.0 in, plates 17.7 in. Feet y 67. Stencil centre y 77, 15 in, head toward rack. */
    const hero = h('svg', { class: 'hero', viewBox: '-60 0 120 104', role: 'img', 'aria-label': 'True-scale top-down 8 by 8 foot platform, rack at back, wood middle band with stencil, plates on rubber' },
      rect(-60, 0, 120, 104, '#D9C7A5'),
      txt(38, 3.4, 'BACK WALL', '#6A6252', 3.6),
      rect(-48, 4, 27, 96, '#33302B'), rect(21, 4, 27, 96, '#33302B'),
      rect(-21, 4, 42, 96, '#E2C896'),
      txt(-34.5, 12, 'rubber', '#F7F3E8', 4), txt(-34.5, 17, '2.25 ft', '#F7F3E8', 4),
      txt(34.5, 12, 'rubber', '#F7F3E8', 4), txt(34.5, 17, '2.25 ft', '#F7F3E8', 4),
      txt(0, 20, 'wood 3.5 ft', '#23201A', 4.4),
      /* rack legs 21.5-24.5 in from centre, on rubber */
      rect(-24.5, 8, 3, 56, '#111111', { stroke: '#F7F3E8', 'stroke-width': .5 }),
      rect(21.5, 8, 3, 56, '#111111', { stroke: '#F7F3E8', 'stroke-width': .5 }),
      rect(-21.5, 8, 43, 3, '#111111'),
      txt(0, 30, 'HYDRA 49 in wide', '#23201A', 4), txt(0, 35, 'legs 56 in deep', '#6A6252', 3.8),
      /* stencil, actual artwork path, black, wood through white cut-outs */
      h('g', { transform: 'translate(0 89) scale(1.309) translate(-8.721 -6.844)' },
        h('path', { d: "M13.506,1.579 L13.209,1.480 L13.032,1.480 L12.900,1.524 L12.933,1.601 L13.220,1.579 L13.396,1.623 L13.573,1.778 L13.595,1.932 L13.573,1.965 L13.506,1.965 L13.429,1.811 L13.363,1.800 L13.220,1.855 L13.065,1.998 L12.944,2.197 L12.823,2.704 L12.713,2.979 L12.580,3.200 L12.426,3.332 L12.205,3.454 L11.853,3.531 L11.378,3.487 L10.981,3.498 L10.805,3.575 L10.695,3.685 L10.596,3.917 L10.651,4.115 L10.706,4.115 L10.717,3.906 L10.816,3.784 L11.081,3.972 L11.147,4.071 L10.860,4.369 L10.728,4.611 L10.651,4.953 L10.673,5.460 L10.364,5.549 L10.077,5.692 L9.912,5.868 L9.846,6.067 L9.493,6.100 L9.041,6.287 L8.853,6.420 L8.633,6.662 L8.567,6.662 L8.545,6.629 L8.556,6.375 L8.512,6.133 L8.412,5.824 L8.225,5.482 L8.214,5.174 L8.059,4.722 L8.567,4.479 L8.931,4.192 L9.195,3.784 L9.283,3.354 L9.614,3.343 L9.824,3.376 L9.868,3.465 L9.868,3.619 L9.713,3.817 L9.791,3.828 L9.945,3.740 L9.967,3.487 L9.923,3.343 L9.791,3.134 L9.548,2.891 L9.427,2.505 L9.427,2.141 L9.504,1.899 L9.625,1.689 L9.868,1.480 L10.166,1.303 L10.441,1.226 L10.794,1.248 L10.992,1.336 L11.235,1.546 L11.742,2.174 L11.919,2.274 L12.128,2.307 L12.316,2.241 L12.514,2.064 L12.801,1.667 L12.757,1.590 L12.602,1.722 L12.327,2.097 L12.216,2.163 L12.029,2.174 L11.875,2.119 L11.378,1.502 L11.158,1.292 L10.992,1.204 L10.772,1.127 L10.518,1.116 L10.287,1.160 L10.022,1.270 L9.504,1.678 L9.305,2.075 L9.294,2.406 L9.339,2.671 L9.416,2.880 L9.636,3.167 L9.581,3.233 L9.250,3.233 L9.195,3.200 L9.019,2.957 L9.074,2.737 L9.041,2.472 L8.942,2.318 L8.787,2.219 L8.765,2.296 L8.953,2.516 L8.942,2.825 L8.886,2.869 L8.688,2.803 L8.578,2.803 L8.523,2.847 L8.942,3.035 L9.096,3.200 L9.173,3.387 L9.173,3.531 L9.118,3.707 L8.820,4.148 L8.390,4.457 L8.181,4.556 L8.004,4.589 L7.894,4.148 L7.927,3.509 L8.048,3.454 L8.357,3.487 L8.390,3.454 L8.269,3.398 L7.960,3.376 L7.585,3.487 L7.674,3.630 L7.585,4.027 L7.685,4.027 L7.740,3.983 L7.795,4.027 L7.861,4.523 L8.137,5.317 L8.126,5.471 L8.048,5.604 L7.740,5.659 L7.618,5.758 L7.618,5.879 L7.519,6.155 L7.497,6.497 L7.519,6.596 L7.607,6.717 L7.685,6.728 L7.784,6.684 L7.828,6.706 L7.828,6.772 L7.707,6.872 L7.585,6.861 L7.409,6.695 L7.420,6.618 L7.343,6.375 L7.365,5.990 L7.486,5.615 L7.354,5.207 L7.343,4.920 L7.420,4.821 L7.652,4.909 L7.707,4.865 L7.740,4.766 L7.674,4.181 L7.585,4.181 L7.607,4.523 L7.552,4.567 L7.376,4.457 L7.244,4.258 L7.233,4.082 L7.277,3.928 L7.508,3.641 L7.464,3.564 L7.365,3.630 L7.166,3.928 L7.133,4.225 L7.221,4.435 L7.420,4.600 L7.453,4.666 L7.354,4.722 L7.266,4.832 L7.233,4.964 L7.244,5.240 L6.990,5.438 L6.858,5.659 L6.758,6.144 L6.791,6.497 L6.858,6.695 L7.078,6.949 L7.244,7.070 L7.199,7.158 L7.056,7.269 L6.847,7.280 L6.615,7.169 L6.328,6.839 L6.218,6.607 L6.163,6.387 L6.141,6.034 L6.185,5.692 L6.306,5.306 L6.505,4.865 L6.582,4.810 L6.758,4.898 L6.946,4.931 L6.924,4.887 L6.637,4.711 L6.549,4.600 L6.461,4.314 L6.483,4.115 L6.736,3.630 L7.166,3.222 L7.475,3.046 L8.026,2.836 L8.026,2.803 L7.949,2.792 L7.552,2.902 L7.332,2.748 L7.233,2.560 L7.233,2.417 L7.310,2.241 L7.420,2.130 L8.093,1.755 L8.258,1.568 L8.313,1.612 L8.269,1.910 L8.148,2.097 L8.026,2.097 L8.026,2.219 L8.093,2.252 L8.622,2.241 L8.633,2.163 L8.346,2.152 L8.291,2.108 L8.412,1.789 L8.412,1.579 L8.346,1.425 L8.247,1.336 L8.148,1.359 L8.104,1.568 L7.938,1.733 L7.420,2.009 L7.210,2.185 L7.144,2.307 L7.122,2.538 L7.188,2.704 L7.376,2.957 L7.067,3.156 L6.769,3.431 L6.406,3.939 L6.339,4.148 L6.339,4.358 L6.461,4.722 L6.284,5.052 L6.119,5.493 L6.031,6.287 L5.987,6.298 L5.623,6.177 L5.590,6.133 L5.601,6.023 L5.557,5.824 L5.711,5.659 L5.711,5.537 L5.623,5.394 L5.634,5.339 L5.964,5.273 L6.097,5.207 L6.086,5.152 L6.174,4.986 L6.075,4.876 L5.865,4.986 L5.160,4.975 L4.972,5.074 L4.906,5.196 L4.906,5.339 L4.939,5.416 L4.917,5.515 L4.983,5.537 L5.038,5.504 L5.016,5.240 L5.138,5.096 L5.799,5.096 L5.987,5.041 L6.042,5.085 L5.987,5.163 L5.623,5.229 L5.512,5.306 L5.501,5.394 L5.601,5.560 L5.601,5.626 L5.490,5.725 L5.347,5.681 L5.457,5.879 L5.457,6.133 L5.325,6.320 L5.049,6.453 L4.663,6.486 L4.355,6.431 L3.991,6.265 L3.858,6.067 L3.881,5.824 L4.035,5.637 L4.344,5.493 L4.763,5.482 L4.785,5.405 L4.432,5.383 L4.266,5.416 L4.013,5.526 L3.847,5.670 L3.759,5.835 L3.748,6.067 L3.484,6.188 L3.274,6.342 L3.120,6.563 L3.009,6.839 L2.987,7.059 L3.054,7.324 L3.208,7.610 L3.395,7.809 L3.792,8.040 L3.958,8.085 L4.145,8.085 L4.454,7.963 L4.597,8.018 L4.862,7.996 L5.027,7.919 L5.226,7.765 L5.700,7.765 L6.350,7.875 L6.472,8.129 L5.964,8.426 L5.479,8.823 L4.983,8.989 L4.244,9.441 L3.814,9.783 L3.517,10.113 L3.296,10.466 L3.142,10.808 L3.098,11.018 L3.098,11.271 L3.131,11.459 L3.252,11.745 L3.528,12.087 L3.759,12.275 L4.013,12.418 L4.542,12.572 L4.906,12.572 L5.634,12.385 L5.777,12.385 L6.141,12.528 L6.428,12.495 L6.615,12.396 L6.769,12.197 L6.802,12.032 L6.769,11.657 L6.681,11.635 L6.703,12.010 L6.637,12.208 L6.549,12.308 L6.383,12.407 L6.108,12.418 L5.799,12.286 L5.579,12.297 L5.523,12.230 L5.898,11.889 L6.229,11.900 L6.317,11.856 L6.395,11.756 L6.461,11.437 L6.560,11.238 L6.725,11.062 L6.957,10.929 L7.012,10.973 L7.001,11.084 L6.825,11.260 L6.714,11.492 L6.802,11.514 L6.902,11.337 L6.968,11.271 L7.045,11.271 L7.188,11.536 L7.431,11.800 L7.652,11.966 L7.894,12.087 L8.291,12.131 L9.603,11.922 L9.802,11.822 L9.978,11.668 L10.397,11.018 L10.573,10.896 L11.103,10.720 L11.092,10.643 L10.607,10.775 L10.331,10.929 L10.210,11.062 L9.901,11.580 L9.680,11.778 L9.537,11.834 L8.953,11.922 L8.897,11.911 L8.875,11.856 L9.328,11.492 L9.713,11.304 L9.813,11.172 L9.879,10.885 L10.121,10.610 L10.276,10.543 L10.607,10.521 L10.750,10.455 L10.838,10.334 L10.838,10.213 L10.772,10.113 L10.772,10.003 L10.827,9.904 L10.992,9.761 L11.213,9.672 L11.478,9.628 L11.643,9.683 L11.764,9.683 L11.853,9.739 L11.830,9.794 L11.654,9.893 L11.555,10.014 L11.478,10.389 L11.367,10.510 L11.224,10.588 L11.246,10.665 L11.445,10.588 L11.566,10.466 L11.621,10.345 L11.643,10.102 L11.830,9.904 L12.007,9.838 L12.382,9.805 L12.470,9.750 L12.514,9.628 L12.724,9.551 L12.977,9.661 L13.143,9.650 L13.330,9.562 L13.451,9.452 L13.738,9.033 L13.804,8.658 L13.749,8.470 L13.540,8.118 L13.540,7.831 L13.429,7.610 L13.253,7.434 L13.187,7.500 L13.374,7.710 L13.440,7.886 L13.418,8.140 L13.341,8.239 L13.143,8.305 L12.911,8.294 L12.580,8.195 L12.371,8.063 L12.514,7.699 L12.624,7.103 L12.757,6.993 L13.065,7.004 L13.319,6.938 L13.352,7.037 L13.253,7.180 L12.823,7.291 L12.845,7.335 L13.076,7.412 L13.198,7.302 L13.352,7.236 L13.429,7.136 L13.451,6.960 L13.352,6.817 L13.286,6.794 L13.076,6.905 L12.977,6.905 L12.889,6.850 L13.121,6.342 L13.231,5.802 L13.330,5.780 L13.694,5.923 L13.705,5.824 L13.385,5.670 L13.231,5.670 L13.121,5.758 L12.955,6.464 L12.834,6.695 L12.613,6.938 L12.283,7.103 L12.040,7.125 L11.709,7.092 L11.400,6.993 L11.434,7.048 L11.599,7.136 L12.007,7.247 L12.139,7.247 L12.426,7.169 L12.481,7.191 L12.448,7.478 L12.294,7.930 L11.985,8.338 L11.654,8.603 L11.125,8.834 L10.761,8.889 L10.485,8.867 L10.463,8.967 L10.618,9.000 L10.629,9.077 L10.132,9.529 L10.188,9.617 L10.573,9.308 L10.728,9.132 L11.136,9.121 L12.139,9.286 L12.283,9.518 L12.272,9.562 L11.720,9.595 L11.511,9.540 L11.356,9.540 L10.992,9.639 L10.827,9.739 L10.684,9.915 L10.651,10.058 L10.750,10.323 L10.673,10.411 L10.177,10.455 L10.011,10.554 L9.846,10.720 L9.791,10.676 L9.791,10.411 L9.669,10.025 L9.835,9.805 L10.066,9.716 L10.022,9.628 L9.824,9.694 L9.603,9.683 L9.405,9.584 L9.383,9.496 L9.272,9.441 L8.820,9.551 L8.556,9.562 L8.423,9.529 L8.137,9.353 L8.093,9.297 L8.104,9.231 L8.015,9.165 L7.828,9.154 L7.541,9.198 L7.409,9.154 L7.166,8.945 L6.979,8.437 L6.858,8.294 L6.571,8.074 L6.505,7.941 L6.494,7.820 L6.615,7.346 L6.935,7.412 L7.133,7.721 L7.089,7.820 L7.144,7.842 L7.354,7.787 L7.519,7.787 L7.718,7.842 L8.170,8.459 L8.313,8.570 L8.324,8.625 L8.567,8.625 L8.512,8.515 L8.324,8.459 L7.949,7.963 L7.828,7.666 L7.817,7.511 L7.883,7.423 L8.137,7.401 L8.302,7.434 L8.501,7.511 L8.809,7.732 L9.030,7.952 L9.173,8.184 L9.195,8.382 L9.151,8.448 L8.677,8.493 L8.710,8.592 L9.129,8.570 L9.482,8.647 L9.603,8.757 L9.735,8.956 L9.769,8.945 L9.780,8.812 L9.879,8.768 L10.309,8.934 L10.331,8.834 L10.099,8.746 L9.923,8.614 L9.735,8.404 L9.724,8.305 L9.802,8.283 L9.967,8.327 L10.177,8.327 L10.331,8.283 L10.529,8.184 L10.794,7.897 L10.893,7.710 L10.992,7.368 L10.981,7.092 L10.915,6.772 L11.158,6.552 L11.213,6.453 L11.235,6.309 L11.301,6.309 L11.500,6.420 L11.698,6.475 L11.875,6.475 L11.985,6.420 L11.952,6.375 L11.720,6.398 L11.478,6.309 L11.180,6.078 L10.915,5.791 L10.794,5.912 L10.783,6.012 L11.081,6.287 L11.114,6.364 L11.081,6.475 L10.827,6.695 L10.463,6.883 L10.430,7.070 L10.320,7.335 L10.044,7.677 L9.857,7.776 L9.669,7.776 L9.548,7.721 L9.460,7.632 L9.405,7.500 L9.405,7.357 L9.504,7.026 L9.570,6.993 L9.625,7.037 L9.548,7.313 L9.559,7.511 L9.614,7.577 L9.758,7.610 L9.912,7.489 L10.132,7.103 L10.177,6.949 L10.419,6.662 L10.397,6.519 L10.177,6.353 L9.967,6.122 L9.978,5.990 L10.044,5.868 L10.143,5.769 L10.320,5.670 L11.147,5.427 L11.654,5.185 L11.731,5.196 L11.731,5.262 L11.577,5.405 L11.059,5.703 L11.125,5.780 L11.467,5.604 L11.764,5.383 L11.919,5.196 L11.952,5.052 L12.007,5.008 L12.106,5.085 L12.249,5.328 L12.349,5.714 L12.305,6.034 L12.194,6.221 L12.084,6.309 L12.117,6.364 L12.316,6.210 L12.415,5.990 L12.437,5.615 L12.371,5.339 L12.205,5.052 L11.996,4.876 L11.709,4.799 L11.687,4.832 L11.886,4.909 L11.875,4.986 L11.092,5.339 L10.882,5.405 L10.827,5.394 L10.794,5.339 L10.794,4.865 L10.926,4.479 L11.180,4.192 L11.456,4.060 L11.830,4.049 L12.029,4.115 L12.216,4.236 L12.547,4.589 L12.856,5.163 L12.878,5.052 L12.834,4.887 L12.580,4.446 L12.657,4.236 L12.845,4.115 L12.977,4.104 L13.087,4.137 L13.341,4.325 L13.584,4.644 L13.705,4.722 L13.793,4.722 L13.848,4.688 L13.815,4.600 L13.881,4.424 L13.881,4.071 L13.914,3.950 L14.014,3.762 L14.124,3.652 L14.256,3.619 L14.278,3.674 L14.190,3.917 L14.157,4.280 L14.289,5.074 L14.278,5.339 L14.146,5.670 L14.058,5.758 L13.859,5.846 L13.848,5.945 L14.091,5.890 L14.300,5.604 L14.400,5.207 L14.400,4.975 L14.278,4.402 L14.267,4.104 L14.344,3.751 L14.455,3.564 L14.433,3.509 L14.278,3.487 L14.168,3.520 L13.914,3.696 L13.793,3.983 L13.760,4.413 L13.661,4.534 L13.341,4.170 L13.076,4.016 L12.768,4.016 L12.624,4.093 L12.448,4.292 L12.194,4.093 L11.952,3.983 L11.544,3.939 L11.279,3.994 L10.926,3.685 L10.970,3.608 L11.048,3.586 L11.610,3.630 L12.018,3.619 L12.272,3.520 L12.569,3.343 L12.691,3.222 L12.812,3.023 L12.933,2.693 L13.010,2.318 L13.132,2.064 L13.319,1.932 L13.418,2.009 L13.540,2.208 L13.617,2.219 L13.661,2.185 L13.672,1.855 L13.606,1.689 Z", fill: '#111111' })),
      /* bar + plates */
      h('line', { x1: -43.3, y1: 79, x2: 43.3, y2: 79, stroke: '#EDEDED', 'stroke-width': 1.4 }),
      rect(-31, 70.15, 5.2, 17.7, '#111111', { stroke: '#F7F3E8', 'stroke-width': .5 }),
      rect(25.8, 70.15, 5.2, 17.7, '#111111', { stroke: '#F7F3E8', 'stroke-width': .5 }),
      /* feet */
      rect(-9.95, 61.85, 3.9, 10.3, '#FFFFFF', { stroke: '#23201A', 'stroke-width': .6, rx: 1.6 }),
      rect(6.05, 61.85, 3.9, 10.3, '#FFFFFF', { stroke: '#23201A', 'stroke-width': .6, rx: 1.6 }),
      txt(0, 103, '8 x 8 ft · stencil 15 in · margin to wood 4.8 in', '#23201A', 3.9));
    root.append(
      h('div', { class: 'stack', style: { gap: '6px', paddingTop: '6px' } },
        h('div', { class: 'eyebrow' }, 'Plan · basement gym · solidified Dec 24, 2026'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'tag' }, 'Rack, pads, mats, platform and stencil, in one place. Storage stays in Basement reset.')),

      K.c.section('Verdict', [
        h('p', { class: 'lead' }, 'The 8 x 8 ft platform is the design to price. Wood 3.5 ft in the middle, rubber 2.25 ft each side, rack at the back, dump straight down in front of the legs. Matt does the big, bulky, cutting work. George does the stencil and coating, the fun part.'),
        h('div', { class: 'nums' },
          num('8 x 8 ft', 'platform, rack back, lift front'),
          num('4.8 in', 'plate margin to wood, up from 1.8 in'),
          num('~$850', 'projected Matt build, range $800–900')),
        hero,
        h('div', { class: 'hint' }, 'True scale, top down, back wall at top. Hydra rack 49 in wide x 56 in deep, legs sit fully on the rubber, 0.5 in clear of the wood edge. Bar 86-5/8 in, plate stack at 205 lb spans 25.8–31.0 in from centre, plates 17.7 in across. Wood edge is 21 in from centre, so the inner plate edge clears it by 4.8 in. With the old 4 ft wood that margin was only 1.8 in. Steve split, his wood is 3.5 ft, mats 2.25 ft each side.'),
        h('p', { class: 'p' }, 'Room: basement Workout Room under the 2015 addition. Evidence points to slab under the plank flooring, so platform and pads are there to protect the flooring and cut noise, not to hold the house up. Interim, the crash pads already work, the layout margin is the problem, not the pads.'),
      ], { by: 'curator · chat Dec 24, 2026, exact measurements', v: 1 }),

      K.c.section('Four layouts, compared', [
        h('table', { class: 'tbl' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Layout'), h('th', {}, 'Footprint'), h('th', {}, 'Drop')),
          h('tr', {}, h('td', {}, 'D2 · vertical mats'), h('td', {}, '6 x 8 ft mats'), h('td', { class: 'yes' }, 'Straight down, pads in front flush to mat edge, 5 in outer margin, no shim')),
          h('tr', {}, h('td', {}, 'C1 · horizontal mats'), h('td', {}, '8 x 6 ft mats'), h('td', {}, 'Pads on floor in front, dump forward to pad centre, no shim')),
          h('tr', {}, h('td', {}, 'Platform 8 x 8 ft'), h('td', {}, '8 x 8 ft'), h('td', { class: 'yes' }, 'Straight down on rubber, 4.8 in margin to wood')),
          h('tr', {}, h('td', {}, 'Platform 8 x 12 ft'), h('td', {}, '8 x 12 ft'), h('td', {}, 'Straight down, rack gets its own 4 ft zone, legs stick 8 in into lift zone')),
        )),
        h('p', { class: 'p' }, 'Now: 4 stall mats, each 3 x 4 ft, horizontal 8 x 6 ft, crash pads outside the rack legs, plates barely reach them with about a 4 in margin, dropping takes accuracy. D2 is the free interim fix, rotate the same 4 mats vertical, 6 x 8 ft, pads in front of the legs. C1 keeps mats horizontal and puts pads fully on the plank floor in front, bigger margins, but it is a real forward dump.'),
        h('p', { class: 'p' }, 'The interactive version is the Gym Layout Planner Space: grid editor, every item movable, centre and mirror, undo and redo, pinch zoom, compare side by side, overlay and wipe, all 4 layouts premade with the stencil on the platforms. This capsule is the stable distillation, the planner is the tool.'),
      ], { by: 'curator · layouts measured Dec 24, 2026', v: 1 }),

      K.c.section('Gear, exact', [
        h('div', {}, [
          rank('·', 'Hydra rack', '49 x 56 in', 'Flat-foot legs 56 in deep, uprights near the back wall. Leg inner edge 21.5 in, outer 24.5 in from centre.'),
          rank('·', 'Barbell', '86-5/8 in', 'Collar face about 25.8 in from centre. At 205 lb the plate stack spans 25.8–31.0 in each side.'),
          rank('·', 'Bumper plates', '17.7 in', '45, 25 and 10 lb pairs. Same diameter, thickness is what moves the stack outward.'),
          rank('·', 'Crash pads', '23 x 30 x 6 in', 'Bells of Steel Deadlift Pads, delivered Dec 23, 2026. Work well. Bar centre on pads sits about 14.9 in off the floor.'),
          rank('·', 'Stall mats', '3 x 4 ft x4', 'Interim flooring now, platform rubber later: cut to 2.25 ft wide, 2 mats end to end per side makes a 2.25 x 8 ft strip. All 4 mats used exactly.'),
        ]),
      ], { by: 'curator · order specs verified Dec 24, 2026', v: 1 }),

      K.c.section('Cost, Matt vs DIY', [
        h('p', { class: 'lead' }, 'Build only, no poly, no stencil painting, no underlay, George supplies the stall mats. Materials tax included, Matt cash, he buys and brings the wood.'),
        h('div', {}, [
          rank('1', 'Matt, 8 x 8 ft, projected', '~$850',
            'Range $800–900. Plywood about $356 with HST (4 spruce + 1 birch, birch cut 4 ft to 3.5 ft, no seam in the wood), screws and glue about $45, labour about $425–475 for 3–4 hours. His actual quote was $1,200 for 12 x 8 ft, materials about $633, labour about $567. Updated 8 x 8 ft quote not yet asked, draft message ready Dec 24, not confirmed sent.'),
          rank('2', 'DIY, 8 x 8 ft, with delivery', '~$510',
            'Retail materials about $425 with tax, plus delivery about $85. Saves about $340 vs Matt, at 6–9 hours unskilled, about $57–38/hr before drill, sander and knife. Cutting rubber mats to 2.25 ft wide is the annoying part.'),
          rank('3', 'DIY, haul it yourself', '~$425',
            'Store-cut pieces, saves about $425 vs Matt. One piece has to travel in one piece for a seamless top: the 3.5 x 8 ft birch sheet, down the basement stairs. Stair landing still unmeasured.'),
        ]),
        h('p', { class: 'p' }, 'Split that makes sense: Matt builds, George finishes. Stencil and coating is a fun, easy side project, 1–2 hours hands-on spread over a day, about $60–80 in poly, paint, roller, tape and sandpaper, test first on the birch offcut strip. That keeps Matt build-only instead of paying for finishing visits.'),
      ], { by: 'curator · costed Dec 24, 2026, retail prices checked Dec 2', v: 1 }),

      K.c.section('Stencil and finish', [
        h('p', { class: 'p' }, 'Clean character only, single black, no text, white cut-outs so the wood shows through. 15 in of ink long, about 13 in across, centred on the 3.5 ft wood band, head toward the rack. At true scale on the full platform it reads small, zoom in, that is the real size against the bar and plates.'),
        h('p', { class: 'p' }, 'Vendor max is 15 in in one piece, order route is an Etsy listing with a mockup proof before cutting. No order placed yet, paint recommendation and total still unanswered. Do not order without the proof.'),
        h('p', { class: 'p' }, 'Finish plan, George does it: light sand, wipe dust, one thin coat of water-based matte poly to seal the birch, tape stencil flat, dab black paint in thin coats so it does not bleed under the edges, peel, dry, then two thin matte coats over the whole wood top. Matte, no gloss, grip matters. Not that many layers, just enough to protect it.'),
      ], { by: 'curator · stencil solidified Dec 17–18, finish split Dec 24', v: 1 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'size', q: 'Platform size: 8 x 8 ft or 8 x 12 ft?', options: ['8 x 8 ft', '8 x 12 ft', 'Undecided'], why: '8 x 8 is cheaper, one-sheet top, bar in front of leg tips. 8 x 12 gives the rack its own zone and more front room.' },
        { key: 'mattquote', q: 'Matt updated quote for 8 x 8 ft, what did he say?', why: 'Draft was ready Dec 24: 8 x 8 ft, wood 3.5 ft, rubber 2.25 ft each side, stencil mention, not many coating layers. Sending it is the next step.' },
        { key: 'landing', q: 'Stair landing measurement, can a 3.5 x 8 ft birch top get down in one piece?', why: 'Decides seamless top vs a seam, and Matt vs DIY transport. Landing depth at the foot of the stairs is the key number.' },
        { key: 'd2test', q: 'D2 vertical mats, tried it yet?', options: ['Works', 'Too narrow', 'Not tried'], why: 'Free interim layout. If D2 feels good, platform urgency drops.' },
        { key: 'stencilorder', q: 'Stencil order: proof approved, paint chosen?', options: ['Ordered', 'Proof stage', 'Not yet'], why: 'Max 15 in, proof before cut, paint and total were unanswered.' },
      ])], { by: 'curator · answers refine the next version', v: 1 }),

      K.c.section('Trigger and checkup', [
        h('div', {}, [
          ['Quote trigger', 'Matt replies on 8 x 8 ft: compare against the ~$850 projection, $800–900 range. Above $950, DIY saving gets serious.'],
          ['Measurement trigger', 'Stair landing measured: if the 3.5 x 8 ft top cannot turn, redesign top seam before anyone buys sheets.'],
          ['Stencil trigger', 'Proof arrives: check bridges, white gaps and head direction before approving the cut.'],
          ['D2 checkup', 'After first clean session on vertical mats: margin feel, dump accuracy, mat width side to side.'],
          ['Build checkup', 'Platform in: tape the plate margin to wood, photograph stencil under the bar, first dump session noise and floor check.'],
        ].map(([a, b]) => h('div', { class: 'li' }, h('b', {}, a), h('span', {}, b)))),
      ], { by: 'curator · watched by the daily job, ping only on trigger', v: 1 }),
    );
  },
});
