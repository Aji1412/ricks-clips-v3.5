/**
 * EpisodeTemplates.js
 * Pre-bundled pure JSON episode templates following the 4-Act Storytelling & Bridging Architecture.
 */

export const EPISODE_TEMPLATES = {
  ep01_prison_heist: {
  "title": "Episode 01 \u2014 The Prisoner Who Tunneled Into a Bank",
  "bpm": 122,
  "storytellingFramework": "4-Act Paradox Loop (Hook -> Context/Trap -> Escalation -> Cutaway Reveal)",
  "shots": [
    {
      "id": "shot_1_hook",
      "label": "Shot 1 \u2022 Hook Sel Penjara",
      "durationSec": 3.5,
      "biome": "institutional",
      "storyBeat": {
        "act": "ACT 1 \u2022 PARADOX HOOK",
        "bridgeType": "SUBVERTED_ACTION",
        "bridgeNote": "Buka langsung di tengah aksi menggali + klaim paradoks (bukan menuju kebebasan) \u2192 potong dengan cross-dissolve 0.35s ke potongan bawah tanah."
      },
      "crossDissolveSec": 0.35,
      "set": {
        "type": "prison_cell",
        "actionAtSec": 0.95,
        "signs": [
          {
            "title": "A.A.C. SHOVEL CO.",
            "subtitle": "NO DIGGING AFTER 9PM",
            "bgHex": "#E8DFCA",
            "pos": [
              -1.15,
              2.05,
              -1.84
            ],
            "withPost": false
          }
        ]
      },
      "cameraPreset": "stage_push",
      "camera": {
        "fovStart": 42,
        "fovEnd": 38,
        "posFrom": [
          0.3,
          2.35,
          4.3
        ],
        "posTo": [
          0.1,
          1.85,
          3.3
        ],
        "lookAtFrom": [
          0.0,
          0.95,
          0.0
        ],
        "lookAtTo": [
          0.1,
          0.72,
          0.1
        ],
        "shake": {
          "start": 0.28,
          "end": 0.48,
          "intensity": 0.14
        }
      },
      "sfxCues": [
        {
          "at": 0.9,
          "type": "shovel_hit",
          "volume": 0.85
        },
        {
          "at": 1.02,
          "type": "pop",
          "volume": 0.65
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.0,
          "text": "He dug"
        },
        {
          "start": 1.0,
          "end": 2.1,
          "text": "a tunnel"
        },
        {
          "start": 2.1,
          "end": 3.5,
          "text": "under his cell."
        }
      ],
      "characters": [
        {
          "name": "PrisonerHook",
          "skin": "cream_warm",
          "outfitColor": "#E67E22",
          "hat": "beanie",
          "rightProp": "shovel",
          "expression": "smug",
          "expressionAfter": {
            "atSec": 1.3,
            "expression": "happy"
          },
          "pose": "dig",
          "talkSync": true,
          "posFrom": [
            -0.35,
            0,
            0.05
          ],
          "rotY": 0.28
        }
      ]
    },
    {
      "id": "shot_2_cutaway",
      "label": "Shot 2 \u2022 Ant-Farm Cutaway",
      "durationSec": 4.0,
      "biome": "urban_day",
      "storyBeat": {
        "act": "ACT 2 \u2022 CONTEXT ANCHOR",
        "bridgeType": "SPATIAL_CUTAWAY_BRIDGE",
        "bridgeNote": "Jawab rasa penasaran Shot 1 secara visual (Ant-Farm Dolly Out): tunjukkan terowongan mengarah ke brankas, sambil membuka paradoks baru."
      },
      "fadeInSec": 0.25,
      "set": {
        "type": "ant_farm_cutaway"
      },
      "cameraPreset": "cutaway_dolly_out",
      "sfxCues": [
        {
          "at": 0.06,
          "type": "whoosh",
          "volume": 0.65
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.1,
          "text": "Yet it"
        },
        {
          "start": 1.1,
          "end": 2.2,
          "text": "didn't lead"
        },
        {
          "start": 2.2,
          "end": 4.0,
          "text": "to freedom."
        }
      ],
      "characters": [
        {
          "name": "TunnelCrawler",
          "skin": "brown_tan",
          "outfitColor": "#E67E22",
          "hat": "robber_mask",
          "expression": "nervous",
          "pose": "crawl",
          "talkSync": true,
          "posFrom": [
            -2.2,
            -2.92,
            -0.75
          ],
          "posTo": [
            2.1,
            -2.92,
            -0.75
          ],
          "rotY": 1.57,
          "scale": 0.68
        },
        {
          "name": "StreetGuard",
          "skin": "cream_light",
          "outfitColor": "#263B59",
          "hat": "guard_cap",
          "rightProp": "mug",
          "expression": "neutral",
          "pose": "walk",
          "talkSync": false,
          "posFrom": [
            -1.4,
            0.02,
            -0.7
          ],
          "posTo": [
            1.4,
            0.02,
            -0.7
          ],
          "rotY": 0,
          "scale": 0.76
        }
      ]
    },
    {
      "id": "shot_3_xray",
      "label": "Shot 3 \u2022 Layar X-Ray",
      "durationSec": 3.5,
      "biome": "institutional",
      "storyBeat": {
        "act": "ACT 3 \u2022 YOU SEE PIVOT",
        "bridgeType": "YOU_SEE_VERBAL_PIVOT",
        "bridgeNote": "Gunakan frasa sakti 'You see,' untuk melompat dari masalah ke twist pelaku sebenarnya lewat layar diegetik X-Ray."
      },
      "crossDissolveSec": 0.35,
      "set": {
        "type": "security_room",
        "screenMode": "xray",
        "signs": [
          {
            "title": "STAFF EXIT",
            "subtitle": "DEFINITELY JUST LUNCH",
            "bgHex": "#F5D033",
            "pos": [
              -1.35,
              0,
              -0.7
            ],
            "rotY": 0.3,
            "withPost": true
          }
        ]
      },
      "cameraPreset": "screen_reveal",
      "sfxCues": [
        {
          "at": 0.25,
          "type": "beep",
          "volume": 0.55
        },
        {
          "at": 1.8,
          "type": "pop",
          "volume": 0.55
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.1,
          "text": "You see,"
        },
        {
          "start": 1.1,
          "end": 2.2,
          "text": "the guards"
        },
        {
          "start": 2.2,
          "end": 3.5,
          "text": "were in on it."
        }
      ],
      "characters": [
        {
          "name": "DeepSkinGuard",
          "skin": "brown_deep",
          "outfitColor": "#1F3352",
          "hat": "guard_cap",
          "rightProp": "lunchbox",
          "expression": "smug",
          "expressionAfter": {
            "atSec": 1.8,
            "expression": "wink"
          },
          "pose": "hold_prop",
          "talkSync": true,
          "posFrom": [
            0.35,
            0,
            0.15
          ],
          "rotY": -0.22
        }
      ]
    },
    {
      "id": "shot_4_payoff",
      "label": "Shot 4 \u2022 Pohon Baja",
      "durationSec": 3.5,
      "biome": "battlefield",
      "storyBeat": {
        "act": "ACT 4 \u2022 IRONIC PAYOFF",
        "bridgeType": "MECHANICAL_CUTAWAY_REVEAL",
        "bridgeNote": "Tutup loop cerita dengan pembuktian mekanis (cangkang pohon terbelah membuka baja) + SFX metallic_clank."
      },
      "fadeInSec": 0.25,
      "set": {
        "type": "battlefield_mud",
        "actionAtSec": 0.8
      },
      "cameraPreset": "high_crane_swoop",
      "camera": {
        "fovStart": 40,
        "fovEnd": 34,
        "posFrom": [
          -1.4,
          1.8,
          4.5
        ],
        "posTo": [
          0.4,
          1.55,
          3.55
        ],
        "lookAtFrom": [
          0.0,
          1.15,
          -0.3
        ],
        "lookAtTo": [
          0.35,
          1.25,
          -0.6
        ]
      },
      "sfxCues": [
        {
          "at": 0.82,
          "type": "metallic_clank",
          "volume": 0.72
        },
        {
          "at": 1.4,
          "type": "pop",
          "volume": 0.55
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.1,
          "text": "Even the"
        },
        {
          "start": 1.1,
          "end": 2.2,
          "text": "fake tree"
        },
        {
          "start": 2.2,
          "end": 3.5,
          "text": "was armor."
        }
      ],
      "characters": [
        {
          "name": "BattlefieldScout",
          "skin": "brown_tan",
          "outfitColor": "#7D7445",
          "hat": "helmet",
          "rightProp": "flashlight",
          "expression": "shocked",
          "pose": "hold_prop",
          "poseAfter": {
            "atSec": 1.4,
            "pose": "shocked"
          },
          "talkSync": true,
          "posFrom": [
            -0.65,
            0.04,
            0.4
          ],
          "rotY": 0.35
        }
      ]
    }
  ]
},
  ep02_space_flush: {
  "title": "Episode 02 \u2014 Why Astronauts Can't Flush in Space",
  "bpm": 126,
  "storytellingFramework": "4-Act Scientific Paradox (Impossible Consequence -> Mission Control -> Hidden Mechanism -> Ironic Loop)",
  "shots": [
    {
      "id": "space_1_hook",
      "label": "Shot 1 \u2022 Hook Kabin Orbit",
      "durationSec": 3.4,
      "biome": "scifi",
      "storyBeat": {
        "act": "ACT 1 \u2022 PARADOX HOOK",
        "bridgeType": "IF_ABSURD_CONSEQUENCE",
        "bridgeNote": "Rumus 'If [aksi sepele], [konsekuensi ekstrem]' langsung di 0:00 dengan ekspresi santai yang kontras."
      },
      "set": {
        "type": "space_cabin",
        "screenMode": "scifi_alert",
        "signs": [
          {
            "title": "ZERO-G TOILET",
            "subtitle": "DO NOT PRESS RED LEVER",
            "bgHex": "#E53935",
            "textHex": "#FFFFFF",
            "pos": [
              -1.05,
              1.0,
              -1.72
            ],
            "withPost": false
          }
        ]
      },
      "cameraPreset": "stage_push",
      "sfxCues": [
        {
          "at": 0.3,
          "type": "beep",
          "volume": 0.6
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.1,
          "text": "If you flush"
        },
        {
          "start": 1.1,
          "end": 2.2,
          "text": "on a spaceship,"
        },
        {
          "start": 2.2,
          "end": 3.4,
          "text": "you're lost."
        }
      ],
      "characters": [
        {
          "name": "Astronaut",
          "skin": "cream_warm",
          "outfitColor": "#FF7A1A",
          "hat": "none",
          "rightProp": "mug",
          "expression": "happy",
          "expressionAfter": {
            "atSec": 2.0,
            "expression": "shocked"
          },
          "pose": "hold_prop",
          "poseAfter": {
            "atSec": 2.0,
            "pose": "shocked"
          },
          "talkSync": true,
          "posFrom": [
            -0.2,
            0,
            0.2
          ],
          "rotY": 0.15
        }
      ]
    },
    {
      "id": "space_2_control",
      "label": "Shot 2 \u2022 Mission Control",
      "durationSec": 3.6,
      "biome": "scifi",
      "storyBeat": {
        "act": "ACT 2 \u2022 WORLD RULES",
        "bridgeType": "YOU_SEE_VERBAL_PIVOT",
        "bridgeNote": "Masuk dengan 'You see,' ke layar diegetik NO GO untuk menetapkan aturan keras dunia cerita."
      },
      "set": {
        "type": "security_room",
        "screenMode": "scifi_alert",
        "signs": [
          {
            "title": "MISSION CONTROL",
            "subtitle": "HOLD IT UNTIL RE-ENTRY",
            "bgHex": "#56CCF2",
            "pos": [
              -1.35,
              0,
              -0.7
            ],
            "rotY": 0.32,
            "withPost": true
          }
        ]
      },
      "cameraPreset": "screen_reveal",
      "sfxCues": [
        {
          "at": 0.2,
          "type": "beep",
          "volume": 0.7
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.1,
          "text": "You see,"
        },
        {
          "start": 1.1,
          "end": 2.3,
          "text": "Mission Control"
        },
        {
          "start": 2.3,
          "end": 3.6,
          "text": "forbids flushing."
        }
      ],
      "characters": [
        {
          "name": "FlightDirector",
          "skin": "brown_deep",
          "outfitColor": "#2C3E50",
          "hat": "none",
          "rightProp": "mug",
          "expression": "angry",
          "pose": "hold_prop",
          "talkSync": true,
          "posFrom": [
            0.4,
            0,
            0.15
          ],
          "rotY": -0.25
        }
      ]
    },
    {
      "id": "space_3_reveal",
      "label": "Shot 3 \u2022 Kristal Es Orbit",
      "durationSec": 3.8,
      "biome": "scifi",
      "storyBeat": {
        "act": "ACT 3 & 4 \u2022 MECHANICAL REVEAL",
        "bridgeType": "CAUSE_EFFECT_PAYOFF",
        "bridgeNote": "Tutup loop: limbah beku menjadi ribuan kristal es berkilau yang menipu sensor navigasi bintang."
      },
      "set": {
        "type": "space_cabin",
        "screenMode": "scifi_alert"
      },
      "cameraPreset": "high_crane_swoop",
      "sfxCues": [
        {
          "at": 0.15,
          "type": "whoosh",
          "volume": 0.65
        },
        {
          "at": 2.2,
          "type": "pop",
          "volume": 0.6
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.2,
          "text": "Frozen droplets"
        },
        {
          "start": 1.2,
          "end": 2.4,
          "text": "glow like"
        },
        {
          "start": 2.4,
          "end": 3.8,
          "text": "fake stars."
        }
      ],
      "characters": [
        {
          "name": "Pilot",
          "skin": "brown_tan",
          "outfitColor": "#F2C94C",
          "hat": "none",
          "rightProp": "flashlight",
          "expression": "nervous",
          "expressionAfter": {
            "atSec": 2.1,
            "expression": "shocked"
          },
          "pose": "shocked",
          "talkSync": true,
          "posFrom": [
            0.1,
            0,
            0.25
          ],
          "rotY": -0.1
        }
      ]
    }
  ]
},
  ep03_spike_effect: {
  "title": "Episode 03 \u2014 The Spike Effect (Urban Psychology)",
  "bpm": 118,
  "storytellingFramework": "4-Act Behavioral Twist (Absurd Proposal -> Failed Normal Fixes -> Shock Test -> Ironic Result)",
  "shots": [
    {
      "id": "spike_1_hook",
      "label": "Shot 1 \u2022 Jalanan Kota Kacau",
      "durationSec": 3.6,
      "biome": "urban_day",
      "storyBeat": {
        "act": "ACT 1 \u2022 PARADOX HOOK",
        "bridgeType": "IF_ABSURD_CONSEQUENCE",
        "bridgeNote": "Buka dengan ide berbahaya yang terdengar bodoh tapi justru menyelamatkan nyawa + sight gag papan bengkel."
      },
      "set": {
        "type": "urban_street",
        "carColor": "#9E1B32",
        "signs": [
          {
            "title": "STOP! PLEASE!",
            "subtitle": "BUMPERTON BODY REPAIR",
            "bgHex": "#E53935",
            "textHex": "#FFFFFF",
            "pos": [
              1.35,
              0,
              -0.75
            ],
            "rotY": -0.32,
            "withPost": true
          }
        ],
        "props": [
          {
            "type": "barrel",
            "color": "#FF7A1A",
            "pos": [
              -1.25,
              0,
              0.6
            ]
          }
        ]
      },
      "cameraPreset": "high_crane_swoop",
      "sfxCues": [
        {
          "at": 0.4,
          "type": "whoosh",
          "volume": 0.65
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.2,
          "text": "Add a spike"
        },
        {
          "start": 1.2,
          "end": 2.4,
          "text": "to every wheel,"
        },
        {
          "start": 2.4,
          "end": 3.6,
          "text": "and crashes drop."
        }
      ],
      "characters": [
        {
          "name": "TrafficOfficer",
          "skin": "cream_light",
          "outfitColor": "#C8E628",
          "hat": "guard_cap",
          "rightProp": "none",
          "expression": "nervous",
          "pose": "shocked",
          "talkSync": true,
          "posFrom": [
            0.35,
            0,
            0.55
          ],
          "rotY": -0.2
        }
      ]
    },
    {
      "id": "spike_2_cctv",
      "label": "Shot 2 \u2022 Pantauan CCTV",
      "durationSec": 3.4,
      "biome": "institutional",
      "storyBeat": {
        "act": "ACT 2 & 3 \u2022 YOU SEE PIVOT",
        "bridgeType": "YOU_SEE_VERBAL_PIVOT",
        "bridgeNote": "Jelaskan Risk Compensation Theory (otak manusia merasa terlalu aman saat fitur keselamatan ditambah)."
      },
      "set": {
        "type": "security_room",
        "screenMode": "cctv",
        "signs": [
          {
            "title": "DAYS SAFE: 0",
            "subtitle": "NEW RECORD SOON?",
            "bgHex": "#F5D033",
            "pos": [
              -1.35,
              0,
              -0.65
            ],
            "rotY": 0.28,
            "withPost": true
          }
        ]
      },
      "cameraPreset": "screen_reveal",
      "sfxCues": [
        {
          "at": 0.2,
          "type": "beep",
          "volume": 0.55
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.0,
          "text": "You see,"
        },
        {
          "start": 1.0,
          "end": 2.2,
          "text": "feeling safe"
        },
        {
          "start": 2.2,
          "end": 3.4,
          "text": "makes us reckless."
        }
      ],
      "characters": [
        {
          "name": "Analyst",
          "skin": "brown_deep",
          "outfitColor": "#2C3E50",
          "hat": "none",
          "rightProp": "mug",
          "expression": "suspicious",
          "pose": "hold_prop",
          "talkSync": true,
          "posFrom": [
            0.38,
            0,
            0.2
          ],
          "rotY": -0.25
        }
      ]
    },
    {
      "id": "spike_3_payoff",
      "label": "Shot 3 \u2022 Taksi Super Patuh",
      "durationSec": 3.5,
      "biome": "urban_day",
      "storyBeat": {
        "act": "ACT 4 \u2022 IRONIC PAYOFF",
        "bridgeType": "IRONIC_CALLBACK",
        "bridgeNote": "Kembali ke jalanan yang sama, tapi kini semua mengemudi super pelan \u2014 skor aman melesat ke 30 hari."
      },
      "set": {
        "type": "urban_street",
        "carColor": "#F5D033",
        "signs": [
          {
            "title": "DAYS SAFE: 30",
            "subtitle": "DRIVING AT 5 MPH",
            "bgHex": "#3DDC97",
            "pos": [
              1.35,
              0,
              -0.75
            ],
            "rotY": -0.32,
            "withPost": true
          }
        ]
      },
      "cameraPreset": "trucking_pan",
      "sfxCues": [
        {
          "at": 0.5,
          "type": "pop",
          "volume": 0.7
        }
      ],
      "captions": [
        {
          "start": 0.0,
          "end": 1.1,
          "text": "Give it a month,"
        },
        {
          "start": 1.1,
          "end": 2.3,
          "text": "everyone drives"
        },
        {
          "start": 2.3,
          "end": 3.5,
          "text": "like a saint."
        }
      ],
      "characters": [
        {
          "name": "HappyOfficer",
          "skin": "brown_tan",
          "outfitColor": "#C8E628",
          "hat": "guard_cap",
          "rightProp": "mug",
          "expression": "smug",
          "expressionAfter": {
            "atSec": 1.5,
            "expression": "wink"
          },
          "pose": "celebrate",
          "talkSync": true,
          "posFrom": [
            -0.3,
            0,
            0.5
          ],
          "rotY": 0.15
        }
      ]
    }
  ]
},
};

export function createBlankShotTemplate(index = 1) {
  return {
    id: `shot_${index}`,
    label: `Shot ${index} • Adegan Baru`,
    durationSec: 3.2,
    biome: 'institutional',
    storyBeat: {
      act: 'ACT 2 • ESCALATION',
      bridgeType: 'YOU_SEE_VERBAL_PIVOT',
      bridgeNote: 'Sambungkan dengan pivot "You see," atau hard-cut ke reaksi karakter.',
    },
    set: {
      type: 'prison_cell',
      actionAtSec: 0.9,
      signs: [
        {
          title: 'SIGN TITLE',
          subtitle: 'SUBTLE SIGHT GAG',
          bgHex: '#F5D033',
          pos: [-1.2, 2.0, -1.84],
          withPost: false,
        },
      ],
    },
    cameraPreset: 'stage_push',
    sfxCues: [{ at: 0.3, type: 'pop', volume: 0.65 }],
    captions: [
      { start: 0.0, end: 1.1, text: 'You see,' },
      { start: 1.1, end: 2.2, text: 'here is' },
      { start: 2.2, end: 3.2, text: 'the twist.' },
    ],
    characters: [
      {
        name: `Hero_${index}`,
        skin: 'cream_warm',
        outfitColor: '#E67E22',
        hat: 'beanie',
        rightProp: 'shovel',
        expression: 'smug',
        pose: 'idle',
        talkSync: true,
        posFrom: [0, 0, 0.15],
        rotY: 0.15,
      },
    ],
  };
}
