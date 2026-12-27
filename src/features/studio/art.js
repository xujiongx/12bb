// A small recording room drawn from the two front views in assets/一二布布/three-views.png.
export function renderRoom(room) {
  room.innerHTML = roomArtwork();
}

export function roomArtwork(preview = false) {
  const ink = '#553329';
  function bear(brown) {
    const id = brown ? 'bubu' : 'yier';
    const coat = brown ? 'url(#caramel)' : 'url(#cream)';
    const blush = brown ? '#ffcf86' : '#ffaeac';
    const color = brown ? '#80c9b7' : '#ff968b';
    const edge = brown ? '#528f87' : '#dc6e67';
    const pads = [-1, 1]
      .map(
        (side) =>
          '<g transform="scale(' +
          side +
          ' 1)">' +
          '<rect x="103" y="-19" width="34" height="77" rx="17" fill="' +
          edge +
          '" transform="rotate(-8 120 20)"/>' +
          '<rect x="94" y="-24" width="32" height="88" rx="16" fill="' +
          color +
          '" transform="rotate(-8 110 20)"/>' +
          '<path d="M102 -11q1-6 7-6m-6 13 1 7" stroke="#fff9ee" stroke-width="4"/>' +
          '<path d="M128 55c-2 12-17 15-24 6" fill="none" stroke-width="3"/>' +
          '</g>',
      )
      .join('');
    const ears = [-1, 1]
      .map(
        (side) =>
          '<g transform="translate(' +
          side * 81 +
          ' -72)"><circle r="29" fill="' +
          (brown ? coat : ink) +
          '"/>' +
          (brown ? '<circle r="17" fill="#86523c" stroke-width="3"/>' : '') +
          '</g>',
      )
      .join('');
    const eyes = [-1, 1]
      .map(
        (side) =>
          '<g transform="translate(' +
          side * 44 +
          ' 28)">' +
          '<ellipse cx="' +
          side * 32 +
          '" cy="22" rx="21" ry="19" stroke="none" fill="' +
          blush +
          '"/>' +
          '<circle class="eye" r="10.7" fill="' +
          ink +
          '" stroke="none"/>' +
          '<path class="happy" d="M-10 2Q-1-14 10 2" fill="none" stroke-width="6"/></g>',
      )
      .join('');
    return (
      '<g id="bear-' +
      id +
      '" transform="translate(' +
      (brown ? 518 : 202) +
      ' 213)">' +
      '<ellipse cx="0" cy="149" rx="110" ry="10" fill="#ac6832" stroke="none" opacity=".24"/>' +
      '<path d="M-62 72Q-88 99-85 134Q-71 147 0 143Q70 142 84 134Q82 97 60 72Z" fill="' +
      coat +
      '"/>' +
      (brown ? '' : '<path d="M-20 79l5 20q6 9 15-2 9 11 15 2l5-20" fill="' + ink + '"/>') +
      '<g class="head">' +
      '<path d="M-121 14C-134-160 134-160 121 14" fill="none" stroke-width="29"/>' +
      '<path d="M-121 14C-134-160 134-160 121 14" fill="none" stroke-width="19" stroke="' +
      color +
      '"/>' +
      '<path d="M-58-109Q-31-122 8-121" fill="none" stroke-width="4" stroke="#fff6e5"/>' +
      ears +
      '<path d="M-108 31C-115-36-80-93 0-93S115-36 108 31C118 88 86 93 0 93S-118 88-108 31Z" fill="' +
      coat +
      '"/>' +
      '<path d="M-94 68Q-83 89 0 88T94 68Q83 82 0 81T-94 68" fill="#c77b48" stroke="none" opacity=".12"/>' +
      eyes +
      '<path class="closed" d="M-11 29c0 8 10 8 11 1 2 7 11 7 11-1" stroke-width="4.6" fill="none"/>' +
      '<g class="talk"><path d="M-12 31Q0 35 12 31C11 54-11 54-12 31Z" fill="#f98782" stroke-width="4"/>' +
      '<path d="M-14 28q1 7 14 3 12 4 14-3" fill="none" stroke-width="4"/></g>' +
      pads +
      '</g>' +
      '<path d="M' +
      (brown ? '120' : '-120') +
      ' 65q' +
      (brown ? 18 : -18) +
      ' 30 0 71" fill="none" stroke-width="4"/>' +
      '<path d="M-92 140c-9-33 37-37 42-7 2 15-34 22-42 7Zm184 0c9-33-37-37-42-7-2 15 34 22 42 7Z" fill="' +
      coat +
      '"/>' +
      '</g>'
    );
  }
  function note(x, y, angle, k) {
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      angle +
      ') scale(' +
      k +
      ')" fill="#845042" stroke="#845042" stroke-width="4"><path d="M0 0v-24l21-2V-4m-21-13 21-3" fill="none"/><ellipse rx="6" ry="4" cx="-5"/><ellipse rx="6" ry="4" cx="16" cy="-4"/></g>'
    );
  }
  const spark = (x, y, k) =>
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    k +
    ')" d="M0-15Q2-1 12 0Q2 2 0 15Q-2 2-12 0Q-2-2 0-15" fill="#ffe389" stroke="#ce8752" stroke-width="2.5"/>';
  const panels = Array.from(
    { length: 20 },
    (_, i) =>
      '<rect x="' +
      (i * 38 - 12) +
      '" y="-24" width="34" height="324" rx="16" fill="url(#wallPanel)"/>',
  ).join('');
  return [
    '<svg viewBox="0 0 720 472" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
    preview
      ? '<style>.talk,.happy{display:none}#bear-yier .closed,#bear-yier .eye{display:none}#bear-yier .talk,#bear-yier .happy{display:block}</style>'
      : '',
    '<defs>',
    '<linearGradient id="sky" x2=".1" y2="1"><stop stop-color="#aadce6"/><stop offset=".85" stop-color="#fff3ce"/></linearGradient>',
    '<linearGradient id="wallPanel" x2=".85" y2=".15"><stop stop-color="#ffe0b4"/><stop offset="1" stop-color="#f8c398"/></linearGradient>',
    '<linearGradient id="cream" x2=".12" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#fffaf2"/></linearGradient>',
    '<linearGradient id="caramel" x2=".11" y2="1"><stop stop-color="#eab692"/><stop offset="1" stop-color="#dfa17b"/></linearGradient>',
    '<linearGradient id="wood" x2=".05" y2="1"><stop stop-color="#ffdcaa"/><stop offset="1" stop-color="#f6c694"/></linearGradient>',
    '<linearGradient id="steel"><stop stop-color="#ffe8c0"/><stop offset=".48" stop-color="#fffae6"/><stop offset="1" stop-color="#d8b691"/></linearGradient>',
    '<clipPath id="pane"><rect x="144" y="42" width="432" height="216" rx="27"/></clipPath>',
    '</defs>',
    '<rect width="720" height="472" fill="#edb084"/>',
    panels,
    '<g stroke-linejoin="round" stroke-linecap="round">',
    '<rect x="119" y="17" width="482" height="268" rx="47" fill="#fff2cf" stroke="#ca875d" stroke-width="4"/>',
    '<rect x="133" y="31" width="454" height="238" rx="37" fill="#daa170" stroke="#edbe87" stroke-width="6"/>',
    '<g clip-path="url(#pane)"><path fill="url(#sky)" d="M130 32h470v264H130Z"/>',
    '<path fill="#fffaf0" d="M112 133Q142 115 176 115C174 73 246 65 256 113Q287 101 304 133Q345 128 345 149H110ZM448 88Q459 71 481 73Q502 31 541 69Q573 56 575 81L609 85v14H431Z"/>',
    '<path fill="#fff" opacity=".55" d="M294 178q5-21 26-18c-1-28 47-35 51-6q27-11 35 14 26-6 33 13H280Z"/>',
    '<path stroke="#fff" opacity=".34" stroke-width="15" d="M325 26 138 213M456 16 183 289"/><path stroke="#fff" stroke-width="6" opacity=".35" d="M354 22 142 234M476 30 204 302"/></g>',
    '<path fill="#f9d9aa" stroke="#ce8c5f" stroke-width="3" d="M0 267H720V370H0Z"/>',
    '<path d="M0 315H720" stroke="#d69461" stroke-width="9"/>',
    '<g stroke="#8c6340" stroke-width="3.5" fill="#a0c67c"><path d="M22 285q-40-52-23-97 28 0 27 74Q30 188 64 192q12 16-31 81 12-40 51-42 11 27-51 51"/><path d="M4 317-5 276H55L46 317Z" fill="#fff4d8"/><rect x="-11" y="268" width="72" height="16" rx="6" fill="#fff5cd"/></g>',
    '<g stroke="#aa7355" stroke-width="3.5"><rect x="644" y="224" width="29" height="90" rx="4" fill="#c4d49d"/><rect x="671" y="250" width="21" height="64" rx="4" fill="#fff3cf"/><rect x="692" y="219" width="23" height="95" rx="5" fill="#ffad8c"/><path d="M649 238h17m-17 6h17m31-11h13m-13 65h13" stroke="#fff5d2"/></g>',
    '<g transform="translate(360 40)"><path d="M-54 0v-53M54 0v-53" stroke="#855447" stroke-width="5"/>',
    '<rect x="-86" y="-22" width="172" height="54" rx="18" fill="#d09973"/><rect x="-86" y="-26" width="172" height="53" rx="17" fill="#704539" stroke="#53332c" stroke-width="4"/>',
    '<rect x="-79" y="-19" width="158" height="38" rx="11" fill="#54342f"/><circle id="lamp" cx="-57" r="8" fill="#ff786b"/>',
    '<text x="13" y="8" text-anchor="middle" font-family="ui-rounded,Arial,sans-serif" font-weight="900" font-size="23" letter-spacing="2.2" fill="#fff4d8">ON AIR</text></g>',
    '<path fill="url(#wood)" stroke="#9d5b3d" stroke-width="4" d="M-7 347H727V484H-7Z"/>',
    '<path d="M0 381h720M0 443h720M120 381l-17 62m495-62 17 62" stroke="#dc9b69" stroke-width="2.5" opacity=".6"/>',
    '<path d="M95 368h41m430 0h50M41 421h48m175 35h96m269-58h72M320 395h51m-75 11h21m-89-30h31" stroke="#ffedca" stroke-width="4"/>',
    '<g stroke="' + ink + '" stroke-width="5">',
    bear(false),
    bear(true),
    '<g id="guest-stage"></g>',
    '<g transform="translate(72 365) rotate(8)"><ellipse cy="19" rx="43" ry="8" stroke="none" fill="#c07b4d" opacity=".25"/>',
    '<path d="M-32-26c-34-10-24 42 3 27l-2-10c-13 5-14-12 0-7Z" fill="#ffefc9" stroke-width="4"/><path d="M-35-27l5 37q3 15 48 8 8-2 9-13l4-36" fill="#fff5de" stroke-width="4"/>',
    '<ellipse cx="-2" cy="-30" rx="33" ry="9" fill="#b9754e" stroke-width="4"/><path d="M-3 7c-27-19-5-25 0-13C4-19 21-9-3 7Z" stroke="none" fill="#ff8c79"/></g>',
    '<g transform="translate(629 371) rotate(-9)" stroke-width="3.2"><path d="M-36-11h82L65 30h-89Z" fill="#ffad80"/><path d="M-35-15h78L56 24h-84Z" fill="#fffaf0"/><path d="M-17-4h37m-32 9h44m-41 9h27" stroke="#c59b79"/><path d="M36 12 59-37l10 5L45 16l-10 6Z" fill="#ffca66"/></g>',
    '<g transform="translate(360 292)"><ellipse cy="99" rx="55" ry="10" fill="#b57246" opacity=".32" stroke="none"/>',
    '<path d="M0 94q-90-2-31 53t-24 63" fill="none" stroke="#785142" stroke-width="5"/><rect x="-8" y="40" width="16" height="49" rx="7" fill="#e6bf90"/>',
    '<rect x="-43" y="83" width="86" height="15" rx="7.5" fill="#986553"/><path d="M-43-4v13a43 43 0 0 0 86 0V-4" stroke-width="13" fill="none"/><path d="M-43-4v13a43 43 0 0 0 86 0V-4" stroke="#be8b69" stroke-width="5" fill="none"/>',
    '<rect x="-33" y="-66" width="66" height="103" rx="32" fill="url(#steel)"/>',
    '<path d="M-11-50h22M-21-37h42M-21-24h42M-21-11h42M-30 2h60" fill="none" stroke-width="5.4"/>',
    '<path d="M0 25C-22 13-5 4 0 14 5 3 22 13 0 25Z" fill="#ff836c" stroke="none"/></g></g>',
    '<g class="room-notes">',
    note(75, 94, -14, 1.1),
    note(660, 145, 14, 0.8),
    spark(55, 147, 0.78),
    spark(658, 70, 0.94),
    spark(339, 119, 0.7),
    spark(371, 181, 0.54),
    '<path d="M375 142c-49-27-13-49-2-29 9-26 47-9 2 29Z" fill="#ff9987" stroke="#a35845" stroke-width="3.6" transform="rotate(9 375 130)"/>',
    '<path d="m334 204 9 11m-2-29 10 17m23 1 8-13m-4 24 10-10" fill="none" stroke="#ad684b" stroke-width="4"/></g></g></svg>',
  ].join('');
}
