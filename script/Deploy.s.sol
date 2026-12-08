// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {CMTATConfidentialWhitelist} from "cmtat-confidential/deployment/CMTATConfidentialWhitelist.sol";
import {ICMTATConstructor} from "CMTAT/contracts/interfaces/technical/ICMTATConstructor.sol";
import {IERC1643CMTAT} from "CMTAT/contracts/interfaces/tokenization/draft-IERC1643CMTAT.sol";

/// @notice Sepolia deployment of the confidential share register: CMTAT-Confidential, allowlist variant,
/// unmodified. Balances and transfer amounts are encrypted with the Zama Protocol; only allowlisted
/// holders can send or receive. Holders are added later from the local interface.
/// The broadcaster becomes the admin (issuer). Its key is never read from .env: use --account.
/// The version deployed is chosen by the Foundry profile, not by this script:
///   v0.3.0 (default profile):  npm run deploy -- --account <name>
///   v1.0.0 (profile v1):       npm run deploy:v1 -- --account <name>
contract Deploy is Script {
    function run() external {
        require(block.chainid == 11155111, "Sepolia only");
        IERC1643CMTAT.DocumentInfo memory terms;
        vm.startBroadcast();
        CMTATConfidentialWhitelist token = new CMTATConfidentialWhitelist(
            "Confidential Share Pilot",
            "CSRPILOT",
            "",
            0,
            msg.sender,
            ICMTATConstructor.ExtraInformationAttributes("CSRPILOT", terms, "Sepolia pilot, no real asset")
        );
        token.enableAllowlist(true);
        vm.stopBroadcast();
        console.log("CMTATConfidentialWhitelist", token.version(), address(token));
        console.log("Admin (issuer)", msg.sender);
    }
}
