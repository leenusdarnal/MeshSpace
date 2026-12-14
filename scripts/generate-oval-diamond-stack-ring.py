import math
from pathlib import Path

import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial

OUT = Path("static/models/oval-diamond-stack-ring")
OUT.mkdir(parents=True, exist_ok=True)

gold = PBRMaterial(
    name="18K Yellow Gold",
    baseColorFactor=[0.83, 0.58, 0.20, 1.0],
    metallicFactor=0.92,
    roughnessFactor=0.22,
)
white_gold = PBRMaterial(
    name="Pale Gold Prong Tips",
    baseColorFactor=[0.92, 0.84, 0.66, 1.0],
    metallicFactor=0.9,
    roughnessFactor=0.2,
)
diamond = PBRMaterial(
    name="Colourless Diamond",
    baseColorFactor=[0.88, 0.96, 1.0, 1.0],
    metallicFactor=0.08,
    roughnessFactor=0.08,
)
meshes = []


def set_mat(mesh, material):
    mesh.visual = trimesh.visual.TextureVisuals(material=material)
    return mesh


def band_mesh(radius, y0, radial_r, axial_r, n_path=256, n_cross=32, name="Band"):
    ts = np.linspace(0, 2 * np.pi, n_path, endpoint=False)
    ps = np.linspace(0, 2 * np.pi, n_cross, endpoint=False)
    vertices = []
    for t in ts:
        radial = np.array([math.sin(t), 0, math.cos(t)])
        center = np.array([radius * math.sin(t), y0, radius * math.cos(t)])
        shoulder = 0.10 * math.exp(-(min(t, 2 * np.pi - t) / 0.75) ** 2)
        ar = axial_r * (1.0 + shoulder)
        for p in ps:
            vertices.append(center + radial * (radial_r * math.cos(p)) + np.array([0, ar * math.sin(p), 0]))
    faces = []
    for i in range(n_path):
        ni = (i + 1) % n_path
        for j in range(n_cross):
            nj = (j + 1) % n_cross
            a, b, c, d = i * n_cross + j, ni * n_cross + j, ni * n_cross + nj, i * n_cross + nj
            faces.extend([[a, b, d], [b, c, d]])
    mesh = trimesh.Trimesh(vertices=np.array(vertices), faces=np.array(faces), process=True)
    mesh.metadata["part_name"] = name
    return mesh


def oval_wire(rx, ry, z, tube_r, n=160, sides=12):
    ts = np.linspace(0, 2 * np.pi, n, endpoint=False)
    ps = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    vertices = []
    for t in ts:
        center = np.array([rx * math.cos(t), ry * math.sin(t), z])
        tangent = np.array([-rx * math.sin(t), ry * math.cos(t), 0.0])
        tangent /= np.linalg.norm(tangent)
        normal = np.array([tangent[1], -tangent[0], 0.0])
        normal /= np.linalg.norm(normal)
        for p in ps:
            vertices.append(center + tube_r * (math.cos(p) * normal + math.sin(p) * np.array([0, 0, 1])))
    faces = []
    for i in range(n):
        ni = (i + 1) % n
        for j in range(sides):
            nj = (j + 1) % sides
            a, b, c, d = i * sides + j, ni * sides + j, ni * sides + nj, i * sides + nj
            faces.extend([[a, b, d], [b, c, d]])
    return trimesh.Trimesh(vertices=np.array(vertices), faces=np.array(faces), process=True)


def cylinder_between(a, b, r1, r2=None, sections=16):
    a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
    vector = b - a
    length = np.linalg.norm(vector)
    if length < 1e-8:
        return trimesh.creation.icosphere(subdivisions=2, radius=r1)
    if r2 is None:
        r2 = r1
    axis = vector / length
    tmp = np.array([0, 0, 1.0]) if abs(axis[2]) < 0.9 else np.array([0, 1.0, 0])
    u = np.cross(axis, tmp)
    u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    vertices = []
    for z, radius in [(-length / 2, r1), (length / 2, r2)]:
        for k in range(sections):
            angle = 2 * np.pi * k / sections
            vertices.append((a + b) / 2 + axis * z + radius * (math.cos(angle) * u + math.sin(angle) * v))
    faces = []
    for k in range(sections):
        nk = (k + 1) % sections
        faces.extend([[k, nk, sections + k], [nk, sections + nk, sections + k]])
    for k in range(1, sections - 1):
        faces.extend([[0, k + 1, k], [sections, sections + k, sections + k + 1]])
    return trimesh.Trimesh(vertices=np.array(vertices), faces=np.array(faces), process=True)


def sphere(center, radius, subdivisions=2):
    mesh = trimesh.creation.icosphere(subdivisions=subdivisions, radius=radius)
    mesh.apply_translation(center)
    return mesh


def rotate_z_axis_to(mesh, direction):
    direction = np.asarray(direction, dtype=float)
    direction /= np.linalg.norm(direction)
    mesh.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], direction))
    return mesh


def round_brilliant(radius=0.48, depth=0.5, n=16):
    vertices, rings = [], []
    levels = [(0.08, -0.60), (0.55, -0.18), (1.0, -0.04), (1.0, 0.04), (0.72, 0.28), (0.42, 0.40)]
    for radius_factor, z in levels:
        ids = []
        for k in range(n):
            angle = 2 * np.pi * k / n
            ids.append(len(vertices))
            vertices.append([radius * radius_factor * math.cos(angle), radius * radius_factor * math.sin(angle), z * depth])
        rings.append(ids)
    faces = []
    for q in range(len(rings) - 1):
        a_ring, b_ring = rings[q], rings[q + 1]
        for k in range(n):
            nk = (k + 1) % n
            if (k + q) % 2:
                faces.extend([[a_ring[k], b_ring[k], a_ring[nk]], [a_ring[nk], b_ring[k], b_ring[nk]]])
            else:
                faces.extend([[a_ring[k], b_ring[k], b_ring[nk]], [a_ring[k], b_ring[nk], a_ring[nk]]])
    center = len(vertices)
    vertices.append([0, 0, 0.40 * depth])
    for k in range(n):
        faces.append([rings[-1][k], rings[-1][(k + 1) % n], center])
    return trimesh.Trimesh(vertices=np.array(vertices), faces=np.array(faces), process=True)


def oval_brilliant(rx=4.25, ry=3.15, crown_h=1.0, pavilion_h=1.45, n=32):
    vertices, rings = [], []
    levels = [
        (0.06, -pavilion_h), (0.52, -0.74 * pavilion_h), (0.91, -0.20 * pavilion_h),
        (1.0, -0.05), (1.0, 0.05), (0.84, 0.55 * crown_h), (0.58, 0.86 * crown_h), (0.43, crown_h),
    ]
    for radius_factor, z in levels:
        ids = []
        for k in range(n):
            angle = 2 * np.pi * k / n
            ids.append(len(vertices))
            vertices.append([rx * radius_factor * math.cos(angle), ry * radius_factor * math.sin(angle), z])
        rings.append(ids)
    faces = []
    for q in range(len(rings) - 1):
        a_ring, b_ring = rings[q], rings[q + 1]
        for k in range(n):
            nk = (k + 1) % n
            if (k + q) % 2:
                faces.extend([[a_ring[k], b_ring[k], a_ring[nk]], [a_ring[nk], b_ring[k], b_ring[nk]]])
            else:
                faces.extend([[a_ring[k], b_ring[k], b_ring[nk]], [a_ring[k], b_ring[nk], a_ring[nk]]])
    center = len(vertices)
    vertices.append([0, 0, crown_h])
    for k in range(n):
        faces.append([rings[-1][k], rings[-1][(k + 1) % n], center])
    culet = len(vertices)
    vertices.append([0, 0, -pavilion_h * 1.01])
    for k in range(n):
        faces.append([culet, rings[0][(k + 1) % n], rings[0][k]])
    return trimesh.Trimesh(vertices=np.array(vertices), faces=np.array(faces), process=True)


inner_radius = 17.3 / 2
radial_thickness = 1.30
radius = inner_radius + radial_thickness
main_y, stack_y = -0.90, 0.90

main = band_mesh(radius, main_y, radial_thickness, 1.02, name="Engagement shank")
set_mat(main, gold)
meshes.append(("Engagement shank", main))
stack = band_mesh(radius, stack_y, 1.10, 0.82, name="Matching stack band")
set_mat(stack, gold)
meshes.append(("Matching stack band", stack))

for name, mesh in [
    ("Upper oval gallery rail", oval_wire(4.02, 2.94, 12.05, 0.20)),
    ("Lower oval gallery rail", oval_wire(3.78, 2.72, 11.68, 0.17)),
]:
    set_mat(mesh, gold)
    meshes.append((name, mesh))

for x in [-2.35, 2.35]:
    mesh = cylinder_between([x, -2.2, 11.68], [x, 2.2, 11.68], 0.16, 0.16, 12)
    set_mat(mesh, gold)
    meshes.append((f"Gallery cross brace {x}", mesh))

for x in [-2.7, 2.7]:
    for yy in [main_y - 0.45, main_y + 0.45]:
        mesh = cylinder_between([x * 0.75, yy, 10.95], [x, yy, 11.95], 0.25, 0.19, 16)
        set_mat(mesh, gold)
        meshes.append((f"Basket support {x} {yy}", mesh))

stone_center_z = 13.02
center = oval_brilliant(4.25, 3.15, 1.02, 1.48, 32)
center.apply_translation([0, main_y, stone_center_z])
set_mat(center, diamond)
meshes.append(("Oval brilliant centre diamond 8.5 x 6.3 mm", center))

prong_positions = [(-3.82, 0.0), (3.82, 0.0), (-1.65, -2.56), (1.65, -2.56), (-1.65, 2.56), (1.65, 2.56)]
for i, (x, y_relative) in enumerate(prong_positions, 1):
    y = main_y + y_relative
    start = np.array([x * 0.94, y * 0.92, 12.18])
    end = np.array([x * 0.98, y * 0.98, 13.15])
    prong = cylinder_between(start, end, 0.26, 0.16, 16)
    set_mat(prong, gold)
    meshes.append((f"Prong {i}", prong))
    tip = sphere(end, 0.19, 2)
    set_mat(tip, white_gold)
    meshes.append((f"Prong tip {i}", tip))

for side in [-1, 1]:
    for index, t_abs in enumerate([0.24, 0.39, 0.54], 1):
        t = side * t_abs
        radial = np.array([math.sin(t), 0, math.cos(t)])
        position = np.array([radius * math.sin(t), main_y, radius * math.cos(t)]) + radial * 1.16
        gem = round_brilliant(0.46, 0.62, 16)
        rotate_z_axis_to(gem, radial)
        gem.apply_translation(position)
        set_mat(gem, diamond)
        meshes.append((f"Engagement shoulder accent {side} {index}", gem))

for index, t in enumerate(np.linspace(-0.77, 0.77, 9), 1):
    radial = np.array([math.sin(t), 0, math.cos(t)])
    position = np.array([radius * math.sin(t), stack_y, radius * math.cos(t)]) + radial * 1.015
    gem = round_brilliant(0.40, 0.52, 16)
    rotate_z_axis_to(gem, radial)
    gem.apply_translation(position)
    set_mat(gem, diamond)
    meshes.append((f"Stack band pavé diamond {index}", gem))
    for sign in [-1, 1]:
        tangent = np.array([math.cos(t), 0, -math.sin(t)])
        bead_position = position + tangent * (0.47 * sign) - radial * 0.12
        bead = sphere(bead_position, 0.095, 1)
        set_mat(bead, gold)
        meshes.append((f"Stack pavé bead {index} {sign}", bead))

# GLB/glTF linear units are metres. Geometry is authored in millimetres for readability;
# convert each part before export because MeshSpace converts imported GLB metres to millimetres.
for _, mesh in meshes:
    mesh.apply_scale(0.001)

scene = trimesh.Scene()
for index, (name, mesh) in enumerate(meshes):
    scene.add_geometry(mesh, geom_name=f"part_{index:02d}", node_name=name)

output = OUT / "model.glb"
scene.export(output)
print(f"Created {output} ({output.stat().st_size} bytes, {len(meshes)} named parts)")
