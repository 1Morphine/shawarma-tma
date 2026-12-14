import { authenticate } from '../server/auth.js';
import { jsonOk, withHttpHandler } from '../server/http.js';

export const GET = withHttpHandler(async (request) => {
  const user = authenticate(request);
  return jsonOk({
    user: {
      id: user.id,
      firstName: user.firstName,
      isAdmin: user.isAdmin,
    },
  });
});
