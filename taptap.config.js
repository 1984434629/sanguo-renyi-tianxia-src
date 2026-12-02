/**
 * Public client configuration only.
 * Never put the TapTap MiniApp secret or session_key in this file.
 */
export const TAPTAP_CONFIG = Object.freeze({
  // HTTPS CloudBase HTTP-trigger URL for cloudfunctions/taptapAuth.
  // Fill this after deploying the server function.
  authEndpoint: "",
  // Public MiniApp ID; server-side secret stays in CloudBase environment variables.
  miniAppId: ""
});
