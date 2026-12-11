import SwiftUI
import SwiftData
import UniformTypeIdentifiers

/// Export everything to a file you keep, and restore it later. This is what
/// makes the data yours rather than the simulator's.
struct BackupBlock: View {
    @Environment(\.modelContext) private var context

    @State private var document: ArchiveDocument?
    @State private var isExporting = false
    @State private var isImporting = false
    @State private var confirmingRestore = false
    @State private var status: String?
    @State private var isError = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Backup")
            BlockLabel("Covers every season, club, player, result and lineup")
                .lineLimit(2)

            BlockButton(title: "Export to a file", fill: Theme.pink, textColor: Theme.onPink) {
                startExport()
            }

            BlockButton(title: "Restore from a file") {
                confirmingRestore = true
            }

            if let status {
                Text(status)
                    .font(Theme.body(13))
                    .foregroundStyle(isError ? Theme.onPink : Theme.subtle)
                    .padding(isError ? 12 : 0)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(isError ? Theme.pink : Color.clear)
            }
        }
        .fileExporter(
            isPresented: $isExporting,
            document: document,
            contentType: .json,
            defaultFilename: ArchiveService.suggestedFilename
        ) { result in
            switch result {
            case .success(let url):
                report("Saved as \(url.lastPathComponent)", isError: false)
            case .failure(let error):
                report("Export failed: \(error.localizedDescription)", isError: true)
            }
        }
        .fileImporter(
            isPresented: $isImporting,
            allowedContentTypes: [.json]
        ) { result in
            handleImport(result)
        }
        .confirmationDialog(
            "Restore from a file?",
            isPresented: $confirmingRestore,
            titleVisibility: .visible
        ) {
            Button("Choose a file", role: .destructive) { isImporting = true }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("Everything currently in the app is replaced by the contents of that file.")
        }
    }

    private func startExport() {
        do {
            let data = try ArchiveService.export(from: context)
            document = ArchiveDocument(data: data)
            isExporting = true
        } catch {
            report("Export failed: \(error.localizedDescription)", isError: true)
        }
    }

    private func handleImport(_ result: Result<URL, Error>) {
        do {
            let url = try result.get()
            // Files chosen outside the app come security scoped.
            let scoped = url.startAccessingSecurityScopedResource()
            defer { if scoped { url.stopAccessingSecurityScopedResource() } }

            let archive = try ArchiveService.decode(try Data(contentsOf: url))
            try ArchiveService.restore(archive, into: context)

            let matches = archive.seasons.reduce(0) { $0 + $1.matches.count }
            report(
                "Restored \(archive.players.count) players, \(archive.seasons.count) seasons, \(matches) matches.",
                isError: false
            )
        } catch {
            report("Restore failed: \(error.localizedDescription)", isError: true)
        }
    }

    private func report(_ message: String, isError: Bool) {
        status = message
        self.isError = isError
    }
}

/// Minimal wrapper so the archive can go through the system file exporter.
struct ArchiveDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }

    var data: Data

    init(data: Data) {
        self.data = data
    }

    init(configuration: ReadConfiguration) throws {
        data = configuration.file.regularFileContents ?? Data()
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}
