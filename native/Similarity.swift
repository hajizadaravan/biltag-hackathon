import Foundation
import NaturalLanguage

private struct Concept: Decodable {
    let title: String
    let quote: String
    let words: [String]

    var text: String {
        [title, quote].filter { !$0.isEmpty }.joined(separator: ". ")
    }

    var isWithinLimits: Bool {
        title.utf16.count <= 160 && quote.utf16.count <= 480 &&
            words.count <= 24 && words.allSatisfy { $0.utf16.count <= 640 }
    }
}

private struct Request: Decodable {
    let source: Concept
    let candidates: [Concept]
}

private struct Match: Encodable {
    let score: Double
    let method: String
}

private func readRequest() throws -> Request? {
    var data = Data()
    while let chunk = try FileHandle.standardInput.read(upToCount: 16_384), !chunk.isEmpty {
        guard data.count + chunk.count <= 768 * 1024 else { return nil }
        data.append(chunk)
    }
    return try JSONDecoder().decode(Request.self, from: data)
}

private func unitVector(_ values: [Double]) -> [Double]? {
    let length = sqrt(values.reduce(0) { $0 + $1 * $1 })
    guard length.isFinite, length > 0 else { return nil }
    return values.map { $0 / length }
}

private func compare(_ source: [Double], _ candidate: [Double], method: String) -> Match? {
    guard source.count == candidate.count else { return nil }
    let score = zip(source, candidate).reduce(0) { $0 + $1.0 * $1.1 }
    return Match(score: max(-1, min(1, score)), method: method)
}

private func wordVector(_ concept: Concept, embedding: NLEmbedding) -> [Double]? {
    var sum = Array(repeating: 0.0, count: embedding.dimension)
    var found = 0
    for word in concept.words {
        guard let vector = embedding.vector(for: word), vector.count == sum.count,
              let unit = unitVector(vector) else { continue }
        found += 1
        for i in sum.indices { sum[i] += unit[i] }
    }
    // Avoid using a centroid dominated by a lone term or sparse vocabulary coverage.
    guard found >= 2, found * 2 >= concept.words.count else { return nil }
    return unitVector(sum)
}

private func scores(for request: Request) -> [Match?] {
    var matches = [Match?](repeating: nil, count: request.candidates.count)
    if !NLEmbedding.supportedSentenceEmbeddingRevisions(for: .turkish).isEmpty,
       let embedding = NLEmbedding.sentenceEmbedding(for: .turkish),
       let source = embedding.vector(for: request.source.text).flatMap(unitVector) {
        for (i, concept) in request.candidates.enumerated() {
            guard let candidate = embedding.vector(for: concept.text).flatMap(unitVector) else { continue }
            matches[i] = compare(source, candidate, method: "nl-sentence")
        }
    }

    if matches.contains(where: { $0 == nil }),
       !NLEmbedding.supportedRevisions(for: .turkish).isEmpty,
       let embedding = NLEmbedding.wordEmbedding(for: .turkish),
       let source = wordVector(request.source, embedding: embedding) {
        for i in request.candidates.indices where matches[i] == nil {
            guard let candidate = wordVector(request.candidates[i], embedding: embedding) else { continue }
            matches[i] = compare(source, candidate, method: "nl-word")
        }
    }
    return matches
}

@main
struct Similarity {
    static func main() throws {
        guard let request = try readRequest(), request.candidates.count <= 128,
              request.source.isWithinLimits,
              request.candidates.allSatisfy(\.isWithinLimits) else { exit(2) }
        let output = try JSONEncoder().encode(scores(for: request))
        FileHandle.standardOutput.write(output)
    }
}
