import Darwin
import Foundation
import Security

@main
enum Credentials {
    private static let service = "local.learning.mac.cloud-credentials"
    private static let maxKeyBytes = 2_048

    static func main() {
        let args = CommandLine.arguments
        guard args.count == 3, ["OpenAI", "OpenRouter"].contains(args[2]) else {
            exit(2)
        }

        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: args[2],
        ]

        switch args[1] {
        case "set":
            guard let key = try? readKey() else { exit(2) }
            if key.isEmpty {
                let status = SecItemDelete(query as CFDictionary)
                finish(status == errSecItemNotFound ? errSecSuccess : status)
            }
            let attributes = [kSecValueData as String: key]
            let item = query.merging(attributes) { _, value in value }
            let status = SecItemAdd(item as CFDictionary, nil)
            if status == errSecDuplicateItem {
                finish(SecItemUpdate(query as CFDictionary, attributes as CFDictionary))
            }
            finish(status)
        case "has":
            finish(SecItemCopyMatching(query as CFDictionary, nil))
        case "get":
            var lookup = query
            lookup[kSecReturnData as String] = true
            var result: CFTypeRef?
            let status = SecItemCopyMatching(lookup as CFDictionary, &result)
            guard status == errSecSuccess else { finish(status) }
            guard let key = result as? Data, !key.isEmpty, isValid(key) else {
                exit(1)
            }
            do {
                try FileHandle.standardOutput.write(contentsOf: key)
            } catch {
                exit(1)
            }
        default:
            exit(2)
        }
    }

    private static func readKey() throws -> Data? {
        var key = Data()
        while let chunk = try FileHandle.standardInput.read(upToCount: maxKeyBytes + 1 - key.count),
              !chunk.isEmpty {
            key.append(chunk)
            if key.count > maxKeyBytes { return nil }
        }
        return isValid(key) ? key : nil
    }

    private static func isValid(_ key: Data) -> Bool {
        key.count <= maxKeyBytes && key.allSatisfy { (0x21...0x7e).contains($0) }
    }

    private static func finish(_ status: OSStatus) -> Never {
        switch status {
        case errSecSuccess: exit(0)
        case errSecItemNotFound: exit(3)
        default: exit(1)
        }
    }
}
