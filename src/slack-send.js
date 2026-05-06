const github = require('@actions/github');
const flatten = require('flat');
const axios = require('axios');
const path = require('path');
const markup = require('markup-js');

const { createWebClient } = require('./web-client');

const authors = {
  cucupac: {
    id: 'U09L0AV3VEY',
    name: 'Adam',
  },
  'n-xlkt': {
    id: 'U09HDCHTRN2',
    name: 'AJ',
  },
  alexanderattar: {
    id: 'U0AKXFHPN5Q',
    name: 'Alexander',
  },
  agonzalez1106: {
    id: 'U04535W2NDU',
    name: 'Angel',
  },
  amorenopaz12: {
    id: 'U07UQNY00VB',
    name: 'Alejandro',
  },
  'christian-unevenlabs': {
    id: 'U09F6T7MJBV',
    name: 'Christian',
  },
  clemsos: {
    id: 'U08KE5SN98F',
    name: 'Clement',
  },
  coco306: {
    id: 'U0A9Z91HHU3',
    name: 'Coco',
  },
  fortoon21: {
    id: 'U0ADU6X9GKE',
    name: 'Conner',
  },
  'cozy-hn': {
    id: 'U0ADU6WL2UU',
    name: 'Cozy',
  },
  'uneven-dan': {
    id: 'U0ARQUMJ3UP',
    name: 'Dan',
  },
  d3or: {
    id: 'U04S33SE7G8',
    name: 'Deor',
  },
  'devops-unevenlabs': {
    id: 'U04NS0VMWNN',
    name: 'Filipe',
  },
  fdmota: {
    id: 'U04NS0VMWNN',
    name: 'Filipe',
  },
  lljxx1: {
    id: 'U04DG6LUMGT',
    name: 'Fun',
  },
  georgeroman: {
    id: 'U03MA663BA6',
    name: 'George',
  },
  GiselleNessi: {
    id: 'U09PY55B04E',
    name: 'Giselle',
  },
  ipeleg: {
    id: 'U03MCJ37NLU',
    name: 'Idan',
  },
  Frizellle: {
    id: 'U07HN9M3SMS',
    name: 'Jacob',
  },
  JadenDurnford: {
    id: 'U047W32LWH2',
    name: 'Jaden',
  },
  jmaier6: {
    id: 'U03MNRB62TT',
    name: 'Jason',
  },
  '0xTxbi': {
    id: 'U08LGTESJ2U',
    name: 'Joseph',
  },
  julien51: {
    id: 'U08LGTET97S',
    name: 'Julien',
  },
  juliusrelay: {
    id: 'U0AAJQ5QXR7',
    name: 'Julius',
  },
  lingzizheng: {
    id: 'U03M3HQQ6RL',
    name: 'Lingzi',
  },
  matirelay: {
    id: 'U0AMZ5WEHK8',
    name: 'Matias',
  },
  maxbayuk: {
    id: 'U085NTXKNJ3',
    name: 'Max',
  },
  lunarmayor: {
    id: 'U03M78F9S3X',
    name: 'Michael',
  },
  nofir: {
    id: 'U03M3HRPV70',
    name: 'Ofir',
  },
  silverbackc: {
    id: 'U0ARXUY0X2L',
    name: 'Nabil',
  },
  pedromcunha: {
    id: 'U03M3HR1TAA',
    name: 'Pedro',
  },
  PeterPython: {
    id: 'U08S76QDY0N',
    name: 'Peter Roth',
  },
  ptrwtts: {
    id: 'U03LVHW6NK1',
    name: 'Peter Watt',
  },
  'relay-renee': {
    id: 'U0AS4AMERV4',
    name: 'Renee',
  },
  rorygeoghegan: {
    id: 'U03M768Q0G5',
    name: 'Rory',
  },
  torpsquatch: {
    id: 'U09TWBVTY4E',
    name: 'Sean',
  },
  SianMorton: {
    id: 'U08FP3TQ0CU',
    name: 'Sian',
  },
  'ted-palmer': {
    id: 'U046R30U4PP',
    name: 'Ted',
  },
  tv3636: {
    id: 'U04H7HTDEH1',
    name: 'Tom',
  },
  Tonix517: {
    id: 'U0A0DBERDEJ',
    name: 'Tony',
  },
  warengonzaga: {
    id: 'U08PFPL3E56',
    name: 'Waren',
  },
  arcticfloyd1984: {
    id: 'U07NP8QKHHN',
    name: 'Yashasvi',
  },
}

const status = {
  failure: ':boom:',
  success: ':rocket:',
}

module.exports = async function slackSend(core) {
  try {
    const botToken = process.env.SLACK_BOT_TOKEN;

    if ((botToken === undefined || botToken.length <= 0)) {
      throw new Error('Need to provide at least one botToken');
    }

    let payload = core.getInput('payload');

    let webResponse;

    const notify_user = payload.search('<status-success-status>') === -1;
    if (payload) {
      for (const s in status) {
        payload = payload.replaceAll(`<status-${s}-status>`, status[s]);
      }
      for (const a in authors) {
        const { id, name } = authors[a];
        const replacement = (notify_user && id) ? `<@${id}>` : name;
        payload = payload.replaceAll(`<author-${a}-author>`, replacement);
      }
      try {
        // confirm it is valid json
        payload = JSON.parse(payload);
      } catch (e) {
        // passed in payload wasn't valid json
        console.log(payload)
        console.error('passed in payload was invalid JSON');
        throw new Error('Need to provide valid JSON payload');
      }
    }

    if (typeof botToken !== 'undefined' && botToken.length > 0) {
      const message = core.getInput('slack-message') || '';
      const channelIds = core.getInput('channel-id') || 'ci';
      const httpsProxy = process.env.HTTPS_PROXY || process.env.https_proxy || '';
      const web = createWebClient(botToken, httpsProxy);

      if (channelIds.length <= 0) {
        console.log('Channel ID is required to run this action. An empty one has been provided');
        throw new Error('Channel ID is required to run this action. An empty one has been provided');
      }

      if (message.length > 0 || payload) {
        const ts = core.getInput('update-ts');
        await Promise.all(channelIds.split(',').map(async (channelId) => {
          if (ts) {
            // update message
            webResponse = await web.chat.update({ ts, channel: channelId.trim(), text: message, ...(payload || {}) });
          } else {
            // post message
            webResponse = await web.chat.postMessage({ channel: channelId.trim(), text: message, ...(payload || {}) });
          }
        }));
      } else {
        console.log('Missing slack-message or payload! Did not send a message via chat.postMessage with botToken', { channel: channelIds, text: message, ...(payload) });
        throw new Error('Missing message content, please input a valid payload or message to send. No Message has been send.');
      }
    }

    if (webResponse && webResponse.ok) {
      core.setOutput('ts', webResponse.ts);
      // return the thread_ts if it exists, if not return the ts
      const thread_ts = webResponse.thread_ts ? webResponse.thread_ts : webResponse.ts;
      core.setOutput('thread_ts', thread_ts);
      // return id of the channel from the response
      core.setOutput('channel_id', webResponse.channel);
    }

    const time = (new Date()).toTimeString();
    core.setOutput('time', time);
  } catch (error) {
    core.setFailed(error);
  }
};
