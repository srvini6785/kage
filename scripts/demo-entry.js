// Served only by scripts/preview.js on the loopback interface.
import {api} from './api.js';

api.init = async function startPreview() {
  this.mode = 'demo';
  this.user = {username:'Demonstração'};
  this.discordReady = false;
  this.messageContent = false;
  this.preferences = {};
};
await import('./app.js');
