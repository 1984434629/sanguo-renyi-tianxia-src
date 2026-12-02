import { TAPTAP_CONFIG } from "../taptap.config.js";

/**
 * TapTap login returns a one-time code. The developer server exchanges it
 * with code2Session and keeps session_key private.
 */
function callTapLogin(tapApi) {
  return new Promise((resolve, reject) => {
    if (typeof tapApi?.login !== "function") {
      reject(new Error("TapTap tap.login() is unavailable"));
      return;
    }
    tapApi.login({
      success: result => result?.code
        ? resolve(result.code)
        : reject(new Error("TapTap login returned no code")),
      fail: reject
    });
  });
}

function postTapRequest(tapApi, url, data) {
  return new Promise((resolve, reject) => {
    tapApi.request({
      url,
      method: "POST",
      data,
      header: { "content-type": "application/json" },
      success: response => {
        const body = response?.data;
        if (Number(response?.statusCode || 200) >= 400) {
          reject(new Error(`TapTap auth server HTTP ${response.statusCode}`));
          return;
        }
        resolve(body);
      },
      fail: reject
    });
  });
}

export async function loginTapTap(tapApi, storage, config = TAPTAP_CONFIG) {
  if (!config.authEndpoint) {
    return { authenticated: false, state: "AUTH_ENDPOINT_REQUIRED" };
  }
  const code = await callTapLogin(tapApi);
  const result = await postTapRequest(tapApi, config.authEndpoint, { code });
  if (!result?.token) throw new Error("TapTap auth server did not return a custom token");
  storage?.setItem?.("taptap-auth-token", result.token);
  return { authenticated: true, userId: result.userId || null };
}
