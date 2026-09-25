"""Prepare the Z-Anatomy model for web use (Blender 4.x and 5.x).

Strips a Z-Anatomy .blend file down to the muscle layer and body surface, joins
sub-muscles into this app's MuscleGroup-shaped names, decimates to a web-friendly
triangle budget, normalizes transform/scale, and exports ./anatomy.glb.

USAGE
-----
Open Z-Anatomy's .blend file in Blender, then in Blender's own Scripting tab
paste this file and hit Run - or headless from a terminal:

    blender path/to/z-anatomy.blend --background --python prepare_anatomy_model.py

FIRST RUN: set DRY_RUN = True below and run it. It changes nothing - it only
prints every collection and object name so you can check the KEEP_COLLECTION_
KEYWORDS / MUSCLE_GROUP_MAP below actually match what's really in this file
before anything gets deleted or joined. Z-Anatomy's exact collection and mesh
names vary by release, so don't trust the defaults here - verify against the
dry run's output first.

Requires the "glTF 2.0" export add-on. In Blender 4.x it ships enabled by
default (Edit > Preferences > Add-ons, "glTF 2.0 format", if it's off). In
Blender 5.x it ships as a built-in core add-on (io_scene_gltf2) and does not
need to be toggled on at all - verified against a Blender 5.2.2 LTS install
that bpy.ops.export_scene.gltf is registered out of the box and that its
filepath/export_format/use_selection/export_apply/export_yup/export_materials
keyword arguments below are unchanged from 4.x, including 'GLB' and 'EXPORT'
still being valid enum values.

READING THE LOG: if the source .blend has a pre-existing dependency cycle
anywhere (Z-Anatomy's own "Oesophagus" curve has one - unrelated to this
script, and not something we can fix or suppress: there's no Blender CLI
flag for it, and '-q'/'--quiet' explicitly still prints warnings/errors),
Blender re-detects and reprints a multi-line WARNING for it on every single
depsgraph update, which can dominate a log file. This script deletes
unrelated collections before doing any per-object work specifically to make
that stop almost immediately (see delete_non_muscle_non_surface) rather than
for the whole run, but if you still need to find this script's own output
in a noisy log, every line Blender itself prints starts with a timestamp
("MM:SS.mmm  category  | ...") or is an indented "| " continuation line;
every line this script prints (progress, "! skipping ...", the final
summary) does not. Filter with, e.g.:
    grep -vE "^[0-9]{2}:[0-9]{2}\\.[0-9]{3}|^ +\\|" export-output.txt
"""

import os
import re

import bmesh
import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# Config - edit these to match your actual Z-Anatomy file. Run with DRY_RUN =
# True first and check the printed collection/object names against them.
# ---------------------------------------------------------------------------

# Set to False only after DRY_RUN output confirms the keywords/map below are right.
DRY_RUN = False

# Case-insensitive substring match against a collection's full ancestry path
# (e.g. "Systems/Muscular System/Lower Limb"). An object is KEPT only if at
# least one of its collections matches one of these. Everything else (skeletal,
# nervous, cardiovascular/vascular, respiratory, digestive, lymphatic,
# endocrine, urinary, reproductive, sensory organs, ...) is deleted.
#
# Verified against this Z-Anatomy build's dry-run output: the top-level
# collection is numerically prefixed ("4: Muscular system"), so "muscular
# system" is required (not just "muscular") - the standalone word "muscular"
# would also match the unrelated "2: Muscular insertions" collection (705
# bone-surface attachment-marking objects, not muscle meshes), and the
# standalone word "muscle" would (harmlessly, since they're all 0-object
# placeholders in this file) match dozens of "Insertions of X muscle" and
# visceral "Muscular layer of X" collections too. This build also links the
# same muscle objects into a parallel "Bonus collection/Muscular system/..."
# breakdown (verified: identical object names + face counts) - "muscular
# system" matches that too, but since Blender objects are singular regardless
# of how many collections reference them, this does not duplicate anything.
KEEP_COLLECTION_KEYWORDS = [
    "muscular system",
]

# Matched the same way as above, but tracked separately from muscles - these
# are kept, joined into one object, and never entered into MUSCLE_GROUP_MAP.
#
# NOT FOUND in this Z-Anatomy build: verified against the dry-run output, and
# double-checked with a read-only pass over the real .blend file, that
# "Integument > Skin > Dermis" is entirely empty - 0 objects - everywhere,
# including under "9: Regions of human body" and "Bonus collection". There is
# no skin/body-outline mesh anywhere in this source file, under any name.
# "skin" as a bare keyword is NOT used here even though it looks like the
# obvious choice - verified it wrongly matches the sibling collection "Skin
# appendages" (hairs, eyelashes, finger/toenails - 14 tiny disconnected
# objects), which would silently produce a fake, non-body-shaped
# "BODY_SURFACE" mesh instead of correctly reporting that there's none. The
# trailing "/" in "integument/skin/" requires the next path segment to be
# exactly "Skin", not "Skin appendages", so it currently (correctly) matches
# nothing. These keywords are left in place - group_body_surface() already
# prints a warning and returns [] instead of crashing when nothing matches -
# in case a different Z-Anatomy release/edition ships real skin geometry, but
# as of this dry run BODY_SURFACE will export empty: decide separately
# whether the app needs a body-silhouette asset from another source.
BODY_SURFACE_COLLECTION_KEYWORDS = [
    "integument/skin/",
    "integumentary",
    "body surface",
    "surface anatomy",
]

# App-level muscle group -> anatomical sub-muscle name fragments (case-
# insensitive substring match against each mesh object's name). Every object
# under a "keep" (muscle) collection whose name matches one of a group's
# fragments gets joined into a single object renamed to that group's key.
# Keys mirror src/components/exercise/MuscleViewer3D.tsx's GLTF_MESH_HINTS -
# keep the two in sync, since that's what actually highlights these meshes.
# Muscle objects that match NO group are left as individual, unjoined meshes
# (still exported, just not one of the app's highlightable groups) rather
# than silently dropped - extend the fragments below instead of losing them.
#
# IMPORTANT: this Z-Anatomy build names objects with SPACES ("Rectus
# abdominis muscle.r"), not underscores/snake_case - fragments below were
# rewritten and verified (via a standalone match simulation against the
# dry-run's object list, not just read by eye) against real names. The
# original underscore-based fragments here (rectus_abdominis,
# deltoideus_pars_clavicularis, biceps_brachii, erector_spinae, ...) would
# have matched NOTHING in this file. Re-verify if pointed at a different
# Z-Anatomy release/export.
MUSCLE_GROUP_MAP: dict[str, list[str]] = {
    "CHEST": ["pectoralis"],
    # Folded in: rectus/transversus abdominis, both obliques, pyramidalis
    # (small triangular muscle immediately anterior to rectus abdominis).
    # Deliberately left OUT (no anatomical "abs" fragment match, and no
    # better-fitting group exists either): quadratus lumborum (posterior
    # abdominal wall - closer to "low back", which this app has no group
    # for), linea alba and inguinal ligament (connective tissue, not
    # muscle). "oblique" alone is too broad here - it also matches
    # extra-ocular ("Superior/Inferior oblique muscle", eye), suboccipital
    # ("Obliquus superior/inferior capitis", neck) and laryngeal ("oblique
    # arytenoid", throat) muscles that share the word but have nothing to
    # do with the abdomen, so the fragment is scoped to "abdominal oblique".
    "ABS_CORE": ["abdominis", "abdominal oblique", "pyramidalis"],
    # Z-Anatomy names deltoid heads by origin, which maps directly onto the
    # anterior/lateral/posterior split: clavicular head = anterior,
    # acromial head = lateral/middle, scapular spinal head = posterior.
    "FRONT_DELTS": ["clavicular part of deltoid"],
    "SIDE_DELTS": ["acromial part of deltoid"],
    "REAR_DELTS": ["spinal part of deltoid"],
    "BICEPS": ["biceps brachii", "brachialis", "coracobrachialis"],
    "TRICEPS": ["triceps brachii"],
    # App-level grouping - Z-Anatomy has no single "forearm" collection.
    # Folded in every muscle whose BELLY sits in the forearm, including the
    # long extrinsic thumb/finger flexors and extensors (flexor/extensor
    # pollicis, extensor indicis, extensor digiti minimi, flexor digitorum
    # profundus/superficialis) even though their tendons run into the hand.
    # Deliberately left OUT: true hand-intrinsic muscles whose bellies are
    # actually inside the hand (thenar/hypothenar group, lumbricals,
    # interossei, adductor pollicis) - those aren't "forearm" in any
    # fitness sense and Z-Anatomy has no HAND group to put them in, so they
    # stay unmatched/individual. "extensor digitorum." (with the trailing
    # dot) is intentional: without it, the fragment "extensor digitorum"
    # would also match the unrelated shin muscle "Extensor digitorum
    # longus" - the dot pins it to the exact forearm object name.
    "FOREARMS": [
        "brachioradialis", "flexor carpi", "extensor carpi", "pronator", "supinator",
        "palmaris longus", "anconeus", "abductor pollicis longus", "extensor indicis",
        "extensor pollicis", "extensor digiti minimi", "flexor digitorum superficialis",
        "flexor digitorum profundus", "flexor pollicis longus", "extensor digitorum.",
    ],
    "TRAPS": ["trapezius"],
    # App-level grouping. Folded in: rhomboids, teres major/minor,
    # infraspinatus, supraspinatus, levator scapulae, and all three erector
    # spinae columns (iliocostalis, longissimus, spinalis - none of which
    # Z-Anatomy actually names "erector spinae"; that Latin compound name
    # doesn't appear anywhere in this file). This app has no separate
    # "lower back"/spinal-erectors group, so - matching the original
    # config's intent to fold erector spinae in here - the whole column
    # goes into UPPER_BACK rather than being silently dropped. Side effect
    # worth knowing about: "spinalis" also catches "Semispinalis colli/
    # thoracis" (the deep transversospinalis group) since that name
    # contains "spinalis" as a substring - left in deliberately as another
    # deep back extensor in the same region, not excluded.
    "UPPER_BACK": [
        "rhomboid", "teres major", "teres minor", "infraspinatus", "supraspinatus",
        "iliocostalis", "longissimus", "spinalis", "levator scapulae",
    ],
    "LATS": ["latissimus dorsi"],
    "GLUTES": ["gluteus"],
    "QUADS": ["vastus lateralis", "vastus medialis", "vastus intermedius", "rectus femoris"],
    "HAMSTRINGS": ["biceps femoris", "semitendinosus", "semimembranosus"],
    "CALVES": ["gastrocnemius", "soleus"],
}

# Two-tier triangle budget instead of one global ratio: the 15 grouped
# MuscleGroup meshes (+ body surface) are what users actually look at and get
# decimated lightly; everything MUSCLE_GROUP_MAP left unmatched (facial/neck
# muscles, hip adductors, hand/foot intrinsics, fasciae, bursae - background
# context only, never highlighted) gets decimated much harder. 70/30 split of
# a 300k overall budget - loose defaults, not tuned to hit an exact final
# size: judge the real output size after gltfjsx --transform compression
# rather than the pre-compression triangle count.
GROUPED_TARGET_TRIANGLES = 210_000
UNMATCHED_TARGET_TRIANGLES = 90_000
TARGET_TRIANGLES = GROUPED_TARGET_TRIANGLES + UNMATCHED_TARGET_TRIANGLES

# Never decimate a mesh below this many triangles, even if the global ratio
# would ask for it - protects small/thin meshes from collapsing into nothing.
MIN_TRIANGLES_PER_OBJECT = 200

# Final standing height (Blender Z axis, i.e. glTF Y-up after export) in
# scene units. 2.8 matches this app's viewer (src/components/exercise/
# MuscleViewer3D.tsx sizes its camera/lighting for a ~2.8-2.84-unit figure).
TARGET_HEIGHT = 2.8

EXPORT_FILENAME = "anatomy.glb"


# ---------------------------------------------------------------------------
# Collection helpers
# ---------------------------------------------------------------------------


def _collection_path(collection: bpy.types.Collection, scene_collection: bpy.types.Collection) -> str:
    """Full ancestry path of a collection, e.g. 'Systems/Muscular System/Lower Limb'."""

    def find_path(node: bpy.types.Collection, target: bpy.types.Collection, trail: list[str]) -> list[str] | None:
        if node == target:
            return trail
        for child in node.children:
            found = find_path(child, target, trail + [child.name])
            if found is not None:
                return found
        return None

    path = find_path(scene_collection, collection, [])
    return "/".join(path) if path else collection.name


def _object_collection_paths(obj: bpy.types.Object, scene_collection: bpy.types.Collection) -> list[str]:
    return [_collection_path(c, scene_collection) for c in obj.users_collection]


def _matches_any(paths: list[str], keywords: list[str]) -> bool:
    lowered = [p.lower() for p in paths]
    return any(kw.lower() in p for p in lowered for kw in keywords)


def print_collection_tree(scene_collection: bpy.types.Collection, indent: int = 0) -> None:
    print("  " * indent + f"[{scene_collection.name}]  ({len(scene_collection.objects)} objects)")
    for obj in scene_collection.objects:
        kind = obj.type
        tri_note = ""
        if obj.type == "MESH":
            tri_note = f" - {len(obj.data.polygons)} faces"
        print("  " * (indent + 1) + f"- {obj.name} [{kind}]{tri_note}")
    for child in scene_collection.children:
        print_collection_tree(child, indent + 1)


# ---------------------------------------------------------------------------
# Mesh/object helpers
# ---------------------------------------------------------------------------


def ensure_object_mode() -> None:
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")


# Objects that couldn't be processed for some reason - not in the active view
# layer, unselectable, a failed join/transform/decimate, etc. Tracked so a
# single bad object logs a warning and gets left out rather than killing a
# 20-minute run, and so the final summary can report how many were dropped.
SKIPPED_OBJECTS: list[str] = []


def record_skip(name: str, reason: str) -> None:
    SKIPPED_OBJECTS.append(f"{name}: {reason}")
    print(f"  ! skipping '{name}': {reason}")


def select_only(objs: list[bpy.types.Object]) -> list[bpy.types.Object]:
    """Selects only the given objects, skipping (with a warning, via
    record_skip) any that can't be selected, instead of raising and killing
    the whole run. Returns the objects actually selected.

    Two distinct Blender behaviors both need handling here, verified against
    this Z-Anatomy file: an object whose collection is fully excluded from
    the active view layer raises RuntimeError on select_set() (caught
    below). An object whose collection merely has viewport visibility
    toggled off (this file ships with ~1,570 objects that way - "Visceral
    systems", "Nervous system", etc. hidden by default, only "Muscular
    system" visible) is a SILENT no-op: select_set(True) raises nothing and
    reports no error, but select_get() afterward is still False. Without the
    select_get() check below, this made every select+bpy.ops.object.*
    (delete/join/modifier_apply/transform_apply) call on such an object
    silently do nothing instead of failing - which is a much worse bug than
    a crash, since it produces wrong output with no error at all."""
    bpy.ops.object.select_all(action="DESELECT")
    selected: list[bpy.types.Object] = []
    for obj in objs:
        try:
            obj.select_set(True)
        except RuntimeError as err:
            record_skip(obj.name, f"could not select: {err}")
            continue
        if not obj.select_get():
            record_skip(obj.name, "select_set() had no effect (object is hidden/unselectable in the active view layer)")
            continue
        selected.append(obj)
    if selected:
        bpy.context.view_layer.objects.active = selected[0]
    return selected


def apply_all_modifiers(obj: bpy.types.Object) -> None:
    """Bakes modifiers (e.g. Armature deform) into the mesh so it's safe to
    delete the objects those modifiers depended on afterward.

    Z-Anatomy links the same mesh datablock into .l/.r pairs (and other
    duplicates), so obj.data is frequently multi-user - Blender refuses to
    apply a modifier to multi-user data ("Modifiers cannot be applied to
    multi-user data"). make_single_user() splits the datablock first so the
    apply actually takes effect instead of silently failing every time."""
    if obj.type != "MESH":
        return
    if not select_only([obj]):
        return
    if obj.data is not None and (obj.data.users > 1 or obj.users > 1):
        try:
            bpy.ops.object.make_single_user(object=True, obdata=True)
        except RuntimeError as err:
            print(f"  ! could not make '{obj.name}' single-user: {err}")
    for mod in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except RuntimeError as err:
            print(f"  ! could not apply modifier '{mod.name}' on '{obj.name}': {err}")
            obj.modifiers.remove(mod)


def triangle_count(obj: bpy.types.Object) -> int:
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    count = sum(len(f.verts) - 2 for f in bm.faces if len(f.verts) >= 3)
    bm.free()
    return count


def triangulate(obj: bpy.types.Object) -> None:
    if not select_only([obj]):
        raise RuntimeError("could not select for triangulate")
    mod = obj.modifiers.new(name="Triangulate", type="TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=mod.name)


def join_objects(objs: list[bpy.types.Object], new_name: str) -> bpy.types.Object:
    selected = select_only(objs)
    if not selected:
        raise RuntimeError(f"no objects available to join into '{new_name}'")
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = new_name
    joined.data.name = new_name
    return joined


def clean_name(name: str) -> str:
    """Strips Blender's '.001'-style duplicate suffixes for matching purposes."""
    return re.sub(r"\.\d+$", "", name)


def is_junk_object(obj: bpy.types.Object) -> bool:
    """Z-Anatomy's per-collection bookkeeping objects and degenerate meshes -
    never real muscle/body-surface geometry, so they must never reach
    KEEP_COLLECTION_KEYWORDS/MUSCLE_GROUP_MAP matching. Verified against the
    dry-run output that these account for a large share of every collection
    (2218 objects in the skeleton collection alone): FONT label objects
    (".g" name suffix, e.g. "Deltoid muscle.g"), zero-face joint markers
    (".j" name suffix, e.g. "Deltoid muscle.j" - note the name alone would
    otherwise substring-match a muscle fragment despite having no geometry),
    and any other mesh with zero faces (e.g. several tendon sheaths)."""
    if obj.type == "FONT":
        return True
    base = clean_name(obj.name)
    if base.endswith(".g") or base.endswith(".j"):
        return True
    if obj.type == "MESH" and len(obj.data.polygons) == 0:
        return True
    return False


# ---------------------------------------------------------------------------
# Pipeline steps
# ---------------------------------------------------------------------------


def _required_dependencies(objs: list[bpy.types.Object]) -> set[bpy.types.Object]:
    """Every object one of `objs`' modifiers or parent chain points at (e.g.
    an Armature deform target, a Curve bevel/taper object, a parent empty).
    These must survive until apply_all_modifiers()/parent_clear() bakes that
    relationship into the kept mesh - deleting them first would make the
    bake silently use a missing/None target (mesh snaps to rest pose, or
    loses its transform) instead of raising anything."""
    deps: set[bpy.types.Object] = set()
    for obj in objs:
        node = obj
        while node.parent is not None:
            deps.add(node.parent)
            node = node.parent
        for mod in obj.modifiers:
            for attr in ("object", "target", "mirror_object", "offset_object"):
                target = getattr(mod, attr, None)
                if isinstance(target, bpy.types.Object):
                    deps.add(target)
    return deps


def _bulk_delete(objs: list[bpy.types.Object], label: str) -> None:
    """Removes objects via the data API (bpy.data.objects.remove) rather than
    select + bpy.ops.object.delete(). Verified empirically that this file
    ships with most non-muscle collections (Visceral systems, Nervous
    system, etc.) hidden-in-viewport by default: objects in them are present
    in the view layer but fail select_set() SILENTLY (no exception - see
    select_only()), which made the select-based delete()/join()/etc a
    total no-op for ~6,500 of this file's ~7,200 objects while reporting
    success and zero skipped objects - the single most dangerous kind of
    bug, wrong output with no error at all. bpy.data.objects.remove() only
    needs the object reference, not selection/visibility, so it works
    unconditionally."""
    if not objs:
        return
    removed = 0
    for obj in list(objs):
        try:
            bpy.data.objects.remove(obj, do_unlink=True)
            removed += 1
        except (RuntimeError, ReferenceError) as err:
            record_skip(obj.name, f"could not delete ({label}): {err}")
    print(f"  Deleted {removed}/{len(objs)} {label} object(s).")


def delete_non_muscle_non_surface(scene_collection: bpy.types.Collection) -> tuple[list[bpy.types.Object], list[bpy.types.Object]]:
    muscle_objs: list[bpy.types.Object] = []
    surface_objs: list[bpy.types.Object] = []
    delete_objs: list[bpy.types.Object] = []

    # Z-Anatomy has objects (e.g. the "BezierCircle" curve used as a hair
    # bevel profile) linked only into collections excluded from the active
    # view layer. Such an object can't be select_set()/deleted/joined at all
    # (RuntimeError: "... cannot be selected because it is not in View Layer
    # ...") regardless of type, so it's skipped up front, before any
    # select/modifier/join operation is attempted on it - not just for
    # curves, for every object type, since bpy.data.objects includes every
    # type (mesh/curve/armature/lattice/empty/...) and any of them can be
    # excluded from the view layer the same way.
    view_layer_names = {o.name for o in bpy.context.view_layer.objects}

    for obj in list(bpy.data.objects):
        if obj.name not in view_layer_names:
            record_skip(obj.name, "not in the active view layer (excluded collection) - left untouched, not exported")
            continue
        if is_junk_object(obj):
            delete_objs.append(obj)
            continue
        paths = _object_collection_paths(obj, scene_collection)
        if obj.type == "MESH" and _matches_any(paths, KEEP_COLLECTION_KEYWORDS):
            muscle_objs.append(obj)
        elif obj.type == "MESH" and _matches_any(paths, BODY_SURFACE_COLLECTION_KEYWORDS):
            surface_objs.append(obj)
        else:
            delete_objs.append(obj)

    print(f"Keeping {len(muscle_objs)} muscle objects, {len(surface_objs)} body-surface objects.")
    print(f"Deleting {len(delete_objs)} other objects (skeleton/organs/nerves/vasculature/etc).")

    # Delete everything unrelated to a kept mesh's modifiers/parenting FIRST,
    # before the modifier-apply loop below - e.g. Z-Anatomy's visceral
    # "Oesophagus" curve has a modifier cycle that makes Blender re-detect
    # and reprint a multi-line dependency-cycle warning on every single
    # depsgraph update for as long as it's in the scene, which otherwise
    # dominates the log and slows the whole run since the modifier-apply/
    # decimate/triangulate/transform loops below each update the depsgraph
    # once per object. Getting rid of it (and the ~700 other unrelated
    # skeleton/organ/nerve/vasculature objects) early makes that noise stop
    # almost immediately instead of for the rest of the run. Objects a kept
    # mesh's modifiers or parent chain still need (most commonly an Armature
    # deform target) are deferred until after baking, same as before.
    kept_objs = muscle_objs + surface_objs
    required = _required_dependencies(kept_objs)
    early_delete = [o for o in delete_objs if o not in required]
    deferred_delete = [o for o in delete_objs if o in required]
    print(f"Deleting {len(early_delete)} object(s) up front (unrelated to any kept mesh's modifiers/parenting)...")
    _bulk_delete(early_delete, "early")
    if deferred_delete:
        print(f"Deferring deletion of {len(deferred_delete)} object(s) still referenced by a kept mesh's modifiers/parenting...")

    # Bake any Armature (or other) deform modifiers into the kept meshes, and
    # break parenting to anything about to be deleted, before deleting it -
    # otherwise a kept mesh can silently snap to its rest pose or vanish.
    for obj in kept_objs:
        apply_all_modifiers(obj)
        if obj.parent is not None:
            if not select_only([obj]):
                continue
            try:
                bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
            except RuntimeError as err:
                record_skip(obj.name, f"could not clear parent: {err}")

    _bulk_delete(deferred_delete, "deferred")

    # Orphaned meshes/armatures/materials left behind by the deleted objects.
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)

    return muscle_objs, surface_objs


def group_muscles(muscle_objs: list[bpy.types.Object]) -> tuple[list[bpy.types.Object], list[bpy.types.Object]]:
    """Returns (grouped, unmatched) separately (rather than one combined list)
    so the caller can decimate each tier to its own budget - grouped/
    highlightable MuscleGroup meshes lightly, unmatched background-context
    meshes much harder."""
    remaining = list(muscle_objs)
    grouped: list[bpy.types.Object] = []

    for group_name, fragments in MUSCLE_GROUP_MAP.items():
        fragments_lower = [f.lower() for f in fragments]
        matches = [o for o in remaining if any(f in clean_name(o.name).lower() for f in fragments_lower)]
        if not matches:
            print(f"  ! no objects matched {group_name} ({fragments}) - check names against the dry run output")
            continue
        try:
            joined = join_objects(matches, group_name)
        except RuntimeError as err:
            record_skip(group_name, f"could not join {len(matches)} objects: {err}")
            # Leave them in `remaining` instead of dropping them - they still
            # get exported individually, just not as one highlightable group.
            continue
        grouped.append(joined)
        for o in matches:
            if o in remaining:
                remaining.remove(o)
        print(f"  {group_name}: joined {len(matches)} objects -> '{joined.name}'")

    if remaining:
        names = ", ".join(o.name for o in remaining)
        print(f"  {len(remaining)} muscle object(s) matched no group, left as-is: {names}")

    return grouped, remaining


def group_body_surface(surface_objs: list[bpy.types.Object]) -> list[bpy.types.Object]:
    if not surface_objs:
        print("  ! no body-surface objects found - check BODY_SURFACE_COLLECTION_KEYWORDS")
        return []
    try:
        joined = join_objects(surface_objs, "BODY_SURFACE")
    except RuntimeError as err:
        record_skip("BODY_SURFACE", f"could not join {len(surface_objs)} objects: {err}")
        return list(surface_objs)
    print(f"  BODY_SURFACE: joined {len(surface_objs)} objects -> '{joined.name}'")
    return [joined]


def decimate_to_budget(objs: list[bpy.types.Object], target_triangles: int, label: str) -> None:
    counts = {o: triangle_count(o) for o in objs}
    total = sum(counts.values())
    print(f"[{label}] Triangle count before decimate: {total:,} (target {target_triangles:,})")

    if total <= target_triangles:
        print(f"[{label}] Already under budget, skipping decimation.")
        return

    ratio = target_triangles / total
    for obj, count in counts.items():
        target_for_obj = max(int(count * ratio), MIN_TRIANGLES_PER_OBJECT)
        obj_ratio = min(1.0, target_for_obj / count) if count else 1.0
        if obj_ratio >= 0.999:
            continue
        if not select_only([obj]):
            continue
        mod = obj.modifiers.new(name="Decimate", type="DECIMATE")
        mod.ratio = obj_ratio
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except RuntimeError as err:
            record_skip(obj.name, f"could not apply decimate: {err}")
            obj.modifiers.remove(mod)


def apply_transforms(objs: list[bpy.types.Object]) -> None:
    selected = select_only(objs)
    if not selected:
        return
    try:
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    except RuntimeError as err:
        print(f"  ! bulk transform_apply on {len(selected)} objects failed ({err}), retrying one at a time...")
        for obj in selected:
            if not select_only([obj]):
                continue
            try:
                bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            except RuntimeError as err2:
                record_skip(obj.name, f"could not apply transform: {err2}")


def combined_bounds(objs: list[bpy.types.Object]) -> tuple[Vector, Vector]:
    mins = Vector((float("inf"),) * 3)
    maxs = Vector((float("-inf"),) * 3)
    for obj in objs:
        for corner in obj.bound_box:
            world = obj.matrix_world @ Vector(corner)
            mins.x, mins.y, mins.z = min(mins.x, world.x), min(mins.y, world.y), min(mins.z, world.z)
            maxs.x, maxs.y, maxs.z = max(maxs.x, world.x), max(maxs.y, world.y), max(maxs.z, world.z)
    return mins, maxs


def center_and_scale(objs: list[bpy.types.Object]) -> None:
    mins, maxs = combined_bounds(objs)
    center = (mins + maxs) / 2
    height = maxs.z - mins.z
    if height <= 0:
        raise RuntimeError("Combined bounding box has zero height - check that mesh objects survived.")

    for obj in objs:
        obj.location -= center
    apply_transforms(objs)

    scale_factor = TARGET_HEIGHT / height
    for obj in objs:
        obj.scale = (scale_factor, scale_factor, scale_factor)
    apply_transforms(objs)

    print(f"Centered at origin, scaled by {scale_factor:.4f} (was {height:.3f} units tall, now {TARGET_HEIGHT}).")


def export_glb(objs: list[bpy.types.Object]) -> str:
    selected = select_only(objs)
    if not selected:
        raise RuntimeError("nothing selectable to export - every surviving object failed to select")
    blend_dir = os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.getcwd()
    out_path = os.path.join(blend_dir, EXPORT_FILENAME)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )
    return out_path


def print_summary(objs: list[bpy.types.Object]) -> None:
    print("\n=== Final mesh summary ===")
    total = 0
    for obj in sorted(objs, key=lambda o: o.name):
        tris = triangle_count(obj)
        total += tris
        print(f"  {obj.name:<24} {tris:>8,} triangles")
    print(f"  {'TOTAL':<24} {total:>8,} triangles")
    print("===========================\n")

    print(f"=== {len(SKIPPED_OBJECTS)} object(s) skipped during processing ===")
    if SKIPPED_OBJECTS:
        for entry in SKIPPED_OBJECTS:
            print(f"  - {entry}")
    print("===========================\n")


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------


def main() -> None:
    scene_collection = bpy.context.scene.collection
    ensure_object_mode()

    if DRY_RUN:
        print("DRY_RUN is True - printing the collection tree and exiting. No changes made.\n")
        print_collection_tree(scene_collection)
        print(
            "\nCheck the collection paths above against KEEP_COLLECTION_KEYWORDS / "
            "BODY_SURFACE_COLLECTION_KEYWORDS, and the object names against MUSCLE_GROUP_MAP, "
            "then set DRY_RUN = False and re-run."
        )
        return

    print("Deleting everything except muscle + body-surface layers...")
    muscle_objs, surface_objs = delete_non_muscle_non_surface(scene_collection)

    print("\nJoining sub-muscles into app-level groups...")
    grouped_muscles, unmatched_muscles = group_muscles(muscle_objs)

    print("\nJoining body-surface parts...")
    surface = group_body_surface(surface_objs)

    all_objs = grouped_muscles + unmatched_muscles + surface
    if not all_objs:
        raise RuntimeError("Nothing left to export - check DRY_RUN output and adjust the keyword/map config.")

    print("\nTriangulating...")
    for obj in all_objs:
        try:
            triangulate(obj)
        except RuntimeError as err:
            record_skip(obj.name, f"could not triangulate: {err}")

    print("\nDecimating to budget (two-tier: grouped MuscleGroups + body surface lightly, unmatched background muscles much harder)...")
    decimate_to_budget(grouped_muscles + surface, GROUPED_TARGET_TRIANGLES, "grouped+surface")
    decimate_to_budget(unmatched_muscles, UNMATCHED_TARGET_TRIANGLES, "unmatched background")

    print("\nApplying transforms, centering, and scaling...")
    apply_transforms(all_objs)
    center_and_scale(all_objs)

    print_summary(all_objs)

    print("Exporting...")
    out_path = export_glb(all_objs)
    print(f"Exported to {out_path}")


if __name__ == "__main__":
    main()
