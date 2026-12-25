import { Hono } from 'hono';

import settings from './settings';
import user from './user';
import bind_address from './bind_address';
import oauth2 from './oauth2';
import user_mail_api from './user_mail_api';

export const api = new Hono<HonoCustomType>();

// settings api
api.get('/user_api/open_settings', settings.openSettings);
api.get('/user_api/settings', settings.settings);

// mail api
api.get('/user_api/mails', user_mail_api.getMails);
api.get('/user_api/mails/:id', user_mail_api.getMail);
api.patch('/user_api/mails/:id/read_state', user_mail_api.updateReadState);
api.delete('/user_api/mails/:id', user_mail_api.deleteMail);
api.get('/user_api/sendbox', user_mail_api.getSendbox);
api.delete('/user_api/sendbox/:id', user_mail_api.deleteSent);

// user api
api.post('/user_api/login', user.login);
api.post('/user_api/verify_code', user.verifyCode);
api.post('/user_api/register', user.register);
api.post('/user_api/delete_account', user.deleteAccount);

// oauth2 api
api.get('/user_api/oauth2/login_url', oauth2.getOauth2LoginUrl);
api.post('/user_api/oauth2/callback', oauth2.oauth2Login);

// bind address api
api.get('/user_api/bind_address', bind_address.getBindedAddresses);
api.post('/user_api/bind_address', bind_address.bind);
api.get('/user_api/bind_address_jwt/:address_id', bind_address.getBindedAddressJwt);
api.post('/user_api/unbind_address', bind_address.unbind);
api.post('/user_api/transfer_address', bind_address.transferAddress);
