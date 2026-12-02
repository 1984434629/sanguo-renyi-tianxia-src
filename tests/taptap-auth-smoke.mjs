import { loginTapTap } from "../src/taptap-auth.js";
const calls = [];
const store = {};
const tap = {
  login(options){ calls.push("login"); options.success({code:"one-time-code"}); },
  request(options){
    calls.push(["request", options.url, options.data]);
    options.success({statusCode:200,data:{token:"custom-session-token",userId:"test-user"}});
  }
};
const result = await loginTapTap(tap, {
  setItem(key,value){store[key]=value;}
}, {authEndpoint:"https://example.invalid/taptap-auth"});
if(!result.authenticated || result.userId!=="test-user") throw Error("login result");
if(store["taptap-auth-token"]!=="custom-session-token") throw Error("token storage");
if(calls[0]!=="login" || calls[1][2].code!=="one-time-code") throw Error("login flow order");
console.log("TapTap login client flow smoke passed", JSON.stringify({result,calls:2,storedToken:true}));
