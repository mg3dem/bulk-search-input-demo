"use client"

import { BulkSearchInput } from "@/components/bulk-search-input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

// Simulated database of valid numeric IDs for demo purposes
const VALID_IDS = [
  "1001", "1002", "1003", "1005", "1007",
  "2100", "2101", "2103", "2105",
  "3200", "3201", "3203", "3205", "3207",
  "4300", "4301", "4303",
]

export default function Page() {
  // Simulated validation function with artificial delay
  const validateItem = async (value: string): Promise<boolean> => {
    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 200 + 50))
    return VALID_IDS.includes(value)
  }

  const handleSearch = (items: { value: string; found: boolean }[]) => {
    console.log("[v0] Search items:", items)
  }

  return (
    <main className="bg-background flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Bulk Search Input</CardTitle>
          <CardDescription>
            Enter IDs separated by commas or spaces. Paste a list or type
            multiple values to switch to bulk mode. Invalid IDs will be marked
            in red.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <BulkSearchInput
            placeholder="Enter numeric IDs (e.g., 1001, 2100, 3200)"
            validateItem={validateItem}
            onSearch={handleSearch}
            bulkThreshold={2}
          />

          <div className="bg-muted/50 rounded-lg p-4">
            <h3 className="mb-2 text-sm font-medium">Try these sample IDs:</h3>
            <div className="text-muted-foreground space-y-1 text-sm">
              <p>
                <span className="font-medium text-green-600 dark:text-green-400">Valid:</span>{" "}
                1001, 1002, 1003, 2100, 2101, 3200, 3201
              </p>
              <p>
                <span className="font-medium text-red-500">Invalid:</span>{" "}
                9999, 8888, 7777, 5555
              </p>
            </div>
            <p className="text-muted-foreground mt-3 text-xs">
              Copy and paste this to test:{" "}
              <code className="bg-muted rounded px-1.5 py-0.5">
                1001, 1002, 9999, 2100, 8888, 3200
              </code>
            </p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
