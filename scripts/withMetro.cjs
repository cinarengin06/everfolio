const fs = require("node:fs");
const path = require("node:path");

function configure(ios) {
  const extension = path.join(ios, "expo-sharing-extension/Info.plist");
  if (fs.existsSync(extension)) {
    const plist = fs.readFileSync(extension, "utf8");
    fs.writeFileSync(extension, plist.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/, "$1Everfolio"));
  }
  const file = path.join(ios, "Everfolio.xcodeproj/xcshareddata/xcschemes/Everfolio.xcscheme");
  const xml = fs.readFileSync(file, "utf8");
  if (xml.includes("scripts/startMetro.command")) return;
  const launch = xml.match(/<LaunchAction\b[^>]*>[\s\S]*?<\/LaunchAction>/)?.[0];
  const target = launch?.match(/<BuildableProductRunnable\b[^>]*>\s*(<BuildableReference\b[\s\S]*?<\/BuildableReference>)/)?.[1];
  if (!target) throw new Error("Everfolio Run target missing in " + file);
  const action = `<ExecutionAction ActionType="Xcode.IDEStandardExecutionActionsCore.ExecutionActionType.ShellScriptAction">
            <ActionContent title="Start Everfolio Metro" scriptText="if [ &quot;$CONFIGURATION&quot; = Debug ]; then /bin/bash &quot;$SRCROOT/../scripts/startMetro.command&quot; --xcode; fi">
               <EnvironmentBuildable>
                  ${target}
               </EnvironmentBuildable>
            </ActionContent>
         </ExecutionAction>`;
  const updated = launch.includes("</PreActions>")
    ? launch.replace("</PreActions>", action + "\n      </PreActions>")
    : launch.replace(/<LaunchAction\b[^>]*>/, "$&\n      <PreActions>\n         " + action + "\n      </PreActions>");
  fs.writeFileSync(file, xml.replace(launch, () => updated));
}

if (require.main === module) configure(path.resolve(__dirname, "../ios"));
module.exports = config => require("expo/config-plugins").withFinalizedMod(config, [
  "ios", mod => {
    configure(mod.modRequest.platformProjectRoot);
    return mod;
  },
]);
