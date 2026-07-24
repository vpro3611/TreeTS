// GeneralTree.ts

export class GeneralTreeNode<T> {
    public value: T;
    public parent: GeneralTreeNode<T> | null = null;
    public children: GeneralTreeNode<T>[] = [];

    constructor(value: T) {
        this.value = value;
    }

    public IsLeaf(): boolean {
        return this.children.length === 0;
    }

    public IsRoot(): boolean {
        return this.parent === null;
    }

    public Depth(): number {
        let d = 0;
        let node: GeneralTreeNode<T> | null = this.parent;
        while (node) {
            d++;
            node = node.parent;
        }
        return d;
    }

    public Height(): number {
        if (this.IsLeaf()) return 0;
        return 1 + Math.max(...this.children.map(c => c.Height()));
    }

}

export class GeneralTree<T> {
    public root: GeneralTreeNode<T> | null;
    private count = 0;

    constructor(rootValue?: T) {
        if (rootValue !== undefined) {
            this.root = new GeneralTreeNode(rootValue);
            this.count = 1;
        } else {
            this.root = null;
        }
    }

    public get Size(): number {
        return this.count;
    }

    public get IsEmpty(): boolean {
        return this.root === null;
    }

    public SetRoot(value: T): GeneralTreeNode<T> {
        if (this.root) {
            throw new Error(`Tree already has a root (${this.root.value}).`);
        }
        this.root = new GeneralTreeNode(value);
        this.count = 1;
        return this.root;
    }

    public AddChild(parent: GeneralTreeNode<T>, value: T): GeneralTreeNode<T> {
        const child = new GeneralTreeNode(value);
        child.parent = parent;
        parent.children.push(child);
        this.count++;
        return child;
    }

    public RemoveLeaf(node: GeneralTreeNode<T>): void {
        if (!node.IsLeaf()) {
            throw new Error("Node is not a leaf.");
        }

        if (node === this.root) {
            this.Clear();
            return;
        }

        const parent = node.parent!;
        parent.children = parent.children.filter(c => c !== node);
        this.count--;
    }

    /** Removes a node and its entire subtree. */
    public RemoveSubtree(node: GeneralTreeNode<T>): void {
        const removedCount = this.countSubtree(node);

        if (node === this.root) {
            this.Clear();
            return;
        }

        const parent = node.parent!;
        parent.children = parent.children.filter(c => c !== node);
        this.count -= removedCount;
    }

    public Clear(): void {
        this.root = null;
        this.count = 0;
    }

    /** Depth-first traversal (pre-order) over the whole tree, or a subtree if given a starting node. */
    public *Traverse(start: GeneralTreeNode<T> | null = this.root): Generator<GeneralTreeNode<T>> {
        if (!start) return;
        yield start;
        for (const child of start.children) {
            yield* this.Traverse(child);
        }
    }

    public Find(predicate: (value: T, node: GeneralTreeNode<T>) => boolean): GeneralTreeNode<T> | null {
        for (const node of this.Traverse()) {
            if (predicate(node.value, node)) return node;
        }
        return null;
    }

    // basically filter 
    public FindAll(predicate: (value: T, node: GeneralTreeNode<T>) => boolean): GeneralTreeNode<T>[] {
        const result: GeneralTreeNode<T>[] = []
        for (const node of this.Traverse()) {
            if (predicate(node.value, node)) result.push(node);
        }
        return result;
    }


    public ForEach(fn: (value: T, node: GeneralTreeNode<T>) => void): void {
        for (const node of this.Traverse()) {
            fn(node.value, node);
        }
    }

    public ToArray(): T[] {
        return [...this.Traverse()].map(n => n.value);
    }

    // private method goes with uncapitalized
    private countSubtree(node: GeneralTreeNode<T>): number {
        let count = 1;
        for (const child of node.children) {
            count += this.countSubtree(child);
        }
        return count;
    }

    /** Height of the whole tree (edges from root to deepest leaf). Empty tree = -1. */
    public Height(): number {
        return this.root?.Height() ?? -1;
    }

        /** Renders the tree as an indented ASCII diagram, e.g.:
     * root
     * ├── A
     * │   └── C
     * └── B
     */
    public PrettyPrint(toLabel: (value: T) => string = String): string {
        if (!this.root) return "(empty)";
 
        const lines: string[] = [toLabel(this.root.value)];
 
        const walk = (node: GeneralTreeNode<T>, prefix: string) => {
            node.children.forEach((child, i) => {
                const isLast = i === node.children.length - 1;
                lines.push(prefix + (isLast ? "└── " : "├── ") + toLabel(child.value));
                walk(child, prefix + (isLast ? "    " : "│   "));
            });
        };
 
        walk(this.root, "");
        return lines.join("\n");
    }
 
    /** Structural + value equality against another tree. Children order matters. */
    public Equals(other: GeneralTree<T>, compare: (a: T, b: T) => boolean = (a, b) => a === b): boolean {
        const sameSubtree = (a: GeneralTreeNode<T> | null, b: GeneralTreeNode<T> | null): boolean => {
            if (a === null && b === null) return true;
            if (a === null || b === null) return false;
            if (!compare(a.value, b.value)) return false;
            if (a.children.length !== b.children.length) return false;
            return a.children.every((child, i) => sameSubtree(child, b.children[i] ?? null));
        };
 
        return sameSubtree(this.root, other.root);
    }


 
    /** All ancestors of a node, from immediate parent up to the root. */
    public Ancestors(node: GeneralTreeNode<T>): GeneralTreeNode<T>[] {
        const result: GeneralTreeNode<T>[] = [];
        let current = node.parent;
        while (current) {
            result.push(current);
            current = current.parent;
        }
        return result;
    }
 
    /** All descendants of a node (excluding itself), pre-order. */
    public Descendants(node: GeneralTreeNode<T>): GeneralTreeNode<T>[] {
        const result: GeneralTreeNode<T>[] = [];
        for (const child of node.children) {
            result.push(...this.Traverse(child));
        }
        return result;
    }
 
    /**
     * Path from nodeA to nodeB found via BFS, treating the tree as an undirected graph
     * (a node's neighbors are its parent and its children). Returns the sequence of
     * nodes from A to B inclusive, or null if there's no path (e.g. different trees).
     */
    public PathBFS(nodeA: GeneralTreeNode<T>, nodeB: GeneralTreeNode<T>): GeneralTreeNode<T>[] | null {
        if (nodeA === nodeB) return [nodeA];
 
        const visited = new Set<GeneralTreeNode<T>>([nodeA]);
        const cameFrom = new Map<GeneralTreeNode<T>, GeneralTreeNode<T>>();
        const queue: GeneralTreeNode<T>[] = [nodeA];
 
        const neighborsOf = (n: GeneralTreeNode<T>): GeneralTreeNode<T>[] =>
            n.parent ? [n.parent, ...n.children] : [...n.children];
 
        while (queue.length > 0) {
            const current = queue.shift()!;
 
            for (const neighbor of neighborsOf(current)) {
                if (visited.has(neighbor)) continue;
                visited.add(neighbor);
                cameFrom.set(neighbor, current);
 
                if (neighbor === nodeB) {
                    const path: GeneralTreeNode<T>[] = [neighbor];
                    let step = current;
                    while (step !== nodeA) {
                        path.unshift(step);
                        step = cameFrom.get(step)!;
                    }
                    path.unshift(nodeA);
                    return path;
                }
 
                queue.push(neighbor);
            }
        }
 
        return null; // no path exists (e.g. nodes belong to different trees)
    }
 
    /** True if at least one node's value satisfies the predicate. */
    public Some(predicate: (value: T, node: GeneralTreeNode<T>) => boolean): boolean {
        for (const node of this.Traverse()) {
            if (predicate(node.value, node)) return true;
        }
        return false;
    }
 
    /** Alias for `some` — reads better at some call sites. */
    public Any(predicate: (value: T, node: GeneralTreeNode<T>) => boolean): boolean {
        return this.Some(predicate);
    }
 
    /** True if every node's value satisfies the predicate (vacuously true for an empty tree). */
    public Every(predicate: (value: T, node: GeneralTreeNode<T>) => boolean): boolean {
        for (const node of this.Traverse()) {
            if (!predicate(node.value, node)) return false;
        }
        return true;
    }
 
    /**
     * Checks internal consistency: parent/child links agree in both directions,
     * no node appears twice, no cycles, and the cached size matches the actual count.
     */
    public Validate(): boolean {
        if (!this.root) return this.count === 0;
        if (this.root.parent !== null) return false;
 
        const seen = new Set<GeneralTreeNode<T>>();
        let actualCount = 0;
 
        const stack: GeneralTreeNode<T>[] = [this.root];
        while (stack.length > 0) {
            const node = stack.pop()!;
 
            if (seen.has(node)) return false; // cycle or shared node
            seen.add(node);
            actualCount++;
 
            for (const child of node.children) {
                if (child.parent !== node) return false; // broken back-pointer
                stack.push(child);
            }
        }
 
        return actualCount === this.count;
    }

    public Clone(mapValue: (value: T) => T = v => v): GeneralTree<T> {
        const cloned = new GeneralTree<T>();
        if (!this.root) return cloned;
 
        const cloneSubtree = (node: GeneralTreeNode<T>, parent: GeneralTreeNode<T> | null): GeneralTreeNode<T> => {
            const copy = new GeneralTreeNode(mapValue(node.value));
            copy.parent = parent;
            copy.children = node.children.map(child => cloneSubtree(child, copy));
            return copy;
        };
 
        cloned.root = cloneSubtree(this.root, null);
        cloned.count = this.count;
        return cloned;
    }

}


/*/ Quick testing 

const tree = new GeneralTree<string>('root');
const child = tree.AddChild(tree.root!, 'child');
const grandchild = tree.AddChild(child, 'grandchild');

console.log(tree.ToArray()); // ['root', 'child', 'grandchild']
console.log(tree.Find(v => v === 'grandchild')?.Depth()); // 2

tree.RemoveSubtree(child); // removes child + grandchild
/*/